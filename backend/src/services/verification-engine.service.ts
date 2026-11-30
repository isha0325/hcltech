import { getSupabaseClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import { evaluateDocumentRules } from '../engine/rule-evaluator';
import { DocumentCategory } from '../types/rules.types';
import {
  GeminiVisionAnalysis,
  VerificationReport,
} from '../types/verification.types';
import { analyzeWithCvOcr } from './cv-ocr-client.service';
import { analyzeDocumentWithGemini } from './gemini-vision.service';
import { buildCorrectionGuidance, computeReadinessScore } from './readiness-score.service';
import { getActiveRuleForCategory } from './rules.service';
import { uploadDocumentToStorage } from './storage.service';

export interface VerifyDocumentInput {
  userId: string;
  sessionId: string;
  category: DocumentCategory;
  fileBuffer: Buffer;
  originalName: string;
  mimeType: string;
}

/**
 * Orchestrates the full pre-submission verification pipeline:
 * Rule load -> Storage & duplicate check -> OpenCV/Tesseract -> Gemini Vision -> Rule Evaluator -> Readiness Score.
 */
export async function verifyUploadedDocument(
  input: VerifyDocumentInput
): Promise<VerificationReport> {
  const supabase = getSupabaseClient();
  const rule = await getActiveRuleForCategory(input.category);

  const { storagePath, fileHash } = await uploadDocumentToStorage(
    input.fileBuffer,
    input.mimeType,
    input.userId,
    input.sessionId,
    input.originalName
  );

  const { data: existingDup } = await supabase
    .from('documents')
    .select('id')
    .eq('file_hash', fileHash)
    .neq('user_id', input.userId)
    .limit(1)
    .maybeSingle();

  const isDuplicateFile = Boolean(existingDup);

  const cvOcr = await analyzeWithCvOcr(
    input.fileBuffer,
    input.originalName,
    input.mimeType,
    rule.qualityThresholds
  );

  const { data: docRow, error: docInsertError } = await supabase
    .from('documents')
    .insert({
      session_id: input.sessionId,
      user_id: input.userId,
      category: input.category,
      original_filename: input.originalName,
      mime_type: input.mimeType,
      storage_path: storagePath,
      file_hash: fileHash,
      page_count: cvOcr.pageCount,
    })
    .select('id')
    .single();

  if (docInsertError || !docRow) {
    throw new AppError(
      500,
      'DOCUMENT_SAVE_FAILED',
      `Failed to save document metadata: ${docInsertError?.message}`
    );
  }

  const documentId = String(docRow.id);

  let gemini: GeminiVisionAnalysis | null = null;
  let geminiFailureReason: string | null = null;
  const canRunVisionAi =
    cvOcr.quality.isReadable ||
    (cvOcr.quality.width >= 200 &&
      cvOcr.quality.height >= 200 &&
      cvOcr.quality.blurScore >= 20);

  if (canRunVisionAi) {
    try {
      gemini = await analyzeDocumentWithGemini(input.fileBuffer, input.mimeType, rule, cvOcr);
    } catch (error) {
      geminiFailureReason = 'Automatic classification is unavailable.';
      console.warn('Vision classification failed:', error instanceof Error ? error.name + ' ' + (error as { code?: string }).code : 'Unknown error');
      gemini = null;
    }
  } else {
    geminiFailureReason = 'Skipped AI category check because image is severely unreadable';
  }

  const { checks, hasHardFail, hasSuspiciousFlag } = evaluateDocumentRules(
    cvOcr,
    gemini,
    rule,
    isDuplicateFile
  );

  if (geminiFailureReason) {
    const relCheck = checks.find((c) => c.name === 'relevance');
    if (relCheck && relCheck.status === 'warning') {
      relCheck.message = `${relCheck.message} (${geminiFailureReason})`;
    }
  }

  const { readinessScore, status } = computeReadinessScore(
    checks,
    hasHardFail,
    hasSuspiciousFlag
  );

  const correctionGuidance = buildCorrectionGuidance(checks, status, gemini);
  const extractedFields = gemini?.extractedFields ?? {};
  const evaluatedAt = new Date().toISOString();

  const { error: resultInsertError } = await supabase.from('verification_results').insert({
    document_id: documentId,
    session_id: input.sessionId,
    readiness_score: readinessScore,
    status,
    checks,
    extracted_fields: extractedFields,
    cv_ocr_summary: cvOcr,
    gemini_analysis: gemini,
    correction_guidance: correctionGuidance,
    rule_version_used: rule.version,
    evaluated_at: evaluatedAt,
  });

  if (resultInsertError) {
    throw new AppError(
      500,
      'VERIFICATION_SAVE_FAILED',
      `Failed to store verification results: ${resultInsertError.message}`
    );
  }

  return {
    documentId,
    sessionId: input.sessionId,
    category: input.category,
    readinessScore,
    status,
    checks,
    extractedFields,
    correctionGuidance,
    ruleVersionUsed: rule.version,
    evaluatedAt,
  };
}

/**
 * Retrieves the latest verification report for a document, enforcing ownership unless admin/reviewer.
 */
export async function getVerificationReportByDocumentId(
  documentId: string,
  userId: string,
  isAdmin: boolean
): Promise<VerificationReport> {
  const supabase = getSupabaseClient();

  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('id, session_id, user_id, category')
    .eq('id', documentId)
    .maybeSingle();

  if (docError || !doc) {
    throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Document not found');
  }

  if (!isAdmin && doc.user_id !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this document');
  }

  const { data: result, error: resError } = await supabase
    .from('verification_results')
    .select('*')
    .eq('document_id', documentId)
    .order('evaluated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (resError || !result) {
    throw new AppError(404, 'VERIFICATION_NOT_FOUND', 'Verification result not found');
  }

  return {
    documentId: String(doc.id),
    sessionId: String(doc.session_id),
    category: String(doc.category),
    readinessScore: Number(result.readiness_score),
    status: result.status,
    checks: result.checks,
    extractedFields: result.extracted_fields ?? {},
    correctionGuidance: result.correction_guidance,
    ruleVersionUsed: Number(result.rule_version_used),
    evaluatedAt: String(result.evaluated_at),
  };
}
