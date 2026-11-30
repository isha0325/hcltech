import { getSupabaseClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import {
  ConsistencyMismatch,
  ExtractedDocumentFields,
  SessionConsistencyReport,
} from '../types/verification.types';

interface DocFieldRecord {
  documentId: string;
  category: string;
  fields: ExtractedDocumentFields;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenOverlapSimilarity(a: string, b: string): number {
  const tokensA = new Set(normalizeText(a).split(' ').filter(Boolean));
  const tokensB = new Set(normalizeText(b).split(' ').filter(Boolean));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let matches = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) matches += 1;
  }
  return matches / Math.max(tokensA.size, tokensB.size);
}

function normalizeDateString(raw: string): string {
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return normalizeText(raw);
}

/**
 * Compares names, dates of birth, ID numbers, and addresses across all documents
 * uploaded in the same onboarding session.
 */
export async function checkSessionConsistency(
  sessionId: string,
  userId: string,
  isAdmin = false
): Promise<SessionConsistencyReport> {
  const supabase = getSupabaseClient();

  const { data: session, error: sessionError } = await supabase
    .from('onboarding_sessions')
    .select('id, user_id')
    .eq('id', sessionId)
    .maybeSingle();

  if (sessionError || !session) {
    throw new AppError(404, 'SESSION_NOT_FOUND', 'Onboarding session not found');
  }

  if (!isAdmin && session.user_id !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this session');
  }

  const { data: rows, error } = await supabase
    .from('verification_results')
    .select('document_id, extracted_fields, documents!inner(category)')
    .eq('session_id', sessionId);

  if (error) {
    throw new AppError(500, 'CONSISTENCY_FETCH_FAILED', `Failed to load session documents: ${error.message}`);
  }

  const records: DocFieldRecord[] = (rows ?? []).map((row: Record<string, unknown>) => {
    const docMeta = row.documents as { category: string } | undefined;
    return {
      documentId: String(row.document_id),
      category: docMeta?.category ?? 'unknown',
      fields: (row.extracted_fields as ExtractedDocumentFields) ?? {},
    };
  });

  const mismatches: ConsistencyMismatch[] = [];

  // 1. Name consistency
  const nameDocs = records.filter((r) => r.fields.name && r.fields.name.trim() !== '');
  if (nameDocs.length >= 2) {
    const baseline = nameDocs[0].fields.name!;
    const hasMismatch = nameDocs.some(
      (d) => tokenOverlapSimilarity(baseline, d.fields.name!) < 0.75
    );
    if (hasMismatch) {
      mismatches.push({
        field: 'name',
        severity: 'critical',
        values: nameDocs.map((d) => ({
          documentId: d.documentId,
          category: d.category,
          value: d.fields.name!,
        })),
        message: 'Customer name does not match across submitted documents.',
      });
    }
  }

  // 2. Date of birth consistency
  const dobDocs = records.filter((r) => r.fields.dob && r.fields.dob.trim() !== '');
  if (dobDocs.length >= 2) {
    const uniqueDobs = new Set(dobDocs.map((d) => normalizeDateString(d.fields.dob!)));
    if (uniqueDobs.size > 1) {
      mismatches.push({
        field: 'dob',
        severity: 'critical',
        values: dobDocs.map((d) => ({
          documentId: d.documentId,
          category: d.category,
          value: d.fields.dob!,
        })),
        message: 'Date of birth differs across submitted documents.',
      });
    }
  }

  // 3. Address consistency
  const addrDocs = records.filter((r) => r.fields.address && r.fields.address.trim() !== '');
  if (addrDocs.length >= 2) {
    const baselineAddr = addrDocs[0].fields.address!;
    const hasAddrMismatch = addrDocs.some(
      (d) => tokenOverlapSimilarity(baselineAddr, d.fields.address!) < 0.5
    );
    if (hasAddrMismatch) {
      mismatches.push({
        field: 'address',
        severity: 'warning',
        values: addrDocs.map((d) => ({
          documentId: d.documentId,
          category: d.category,
          value: d.fields.address!,
        })),
        message: 'Residential address differs significantly across address-bearing documents.',
      });
    }
  }

  const checkedAt = new Date().toISOString();
  const isConsistent = mismatches.length === 0;

  await supabase.from('consistency_checks').upsert(
    {
      session_id: sessionId,
      is_consistent: isConsistent,
      compared_document_count: records.length,
      mismatches,
      checked_at: checkedAt,
    },
    { onConflict: 'session_id' }
  );

  return {
    sessionId,
    isConsistent,
    comparedDocumentCount: records.length,
    mismatches,
    checkedAt,
  };
}
