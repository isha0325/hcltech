"use client";

import React, { useState } from "react";
import { ShieldCheck, AlertCircle, RotateCcw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CategorySelector } from "@/components/upload/category-selector";
import { DocumentDropzone } from "@/components/upload/document-dropzone";
import { VerificationProgress } from "@/components/verification/verification-progress";
import { ReadinessScoreCard } from "@/components/verification/readiness-score-card";
import { CheckBreakdown } from "@/components/verification/check-breakdown";
import { CorrectionAssistant } from "@/components/verification/correction-assistant";
import { useDocumentUpload } from "@/hooks/use-document-upload";
import type { DocumentCategoryId } from "@/types/document";

export default function OnboardingUploadPage() {
  const [category, setCategory] = useState<DocumentCategoryId | "">("");
  const [file, setFile] = useState<File | null>(null);

  const {
    isUploading,
    isVerifying,
    progress,
    error,
    lastDocumentId,
    result,
    submitAndVerify,
    retryVerification,
    reset,
  } = useDocumentUpload();

  const isBusy = isUploading || isVerifying;
  const canSubmit = Boolean(category && file && !isBusy);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!category || !file) return;
    await submitAndVerify(file, category);
  };

  const handleReupload = () => {
    setFile(null);
    reset();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Upload &amp; Verify Document
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Run pre-submission checks for category match (Gemini Vision), image quality (OpenCV), and mandatory fields/expiry (Tesseract OCR + rules).
        </p>
      </div>

      {!result && (
        <Card>
          <CardHeader>
            <CardTitle>Document Submission</CardTitle>
            <CardDescription>
              Select the document category and upload a clear JPEG, PNG, or PDF file.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <CategorySelector
                value={category}
                onChange={setCategory}
                disabled={isBusy}
              />

              <DocumentDropzone
                file={file}
                onFileSelect={setFile}
                disabled={isBusy}
              />

              {error && (
                <div
                  role="alert"
                  className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <div>
                      <p className="font-semibold">Verification Error</p>
                      <p className="mt-0.5 text-xs text-red-700">{error}</p>
                    </div>
                  </div>
                  {lastDocumentId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => retryVerification(lastDocumentId)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Retry Verification
                    </Button>
                  )}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">
                  Files are validated before submission and never stored in browser local storage.
                </p>
                <Button type="submit" size="lg" disabled={!canSubmit}>
                  <ShieldCheck className="h-4 w-4" />
                  {isUploading
                    ? "Uploading..."
                    : isVerifying
                    ? "Verifying..."
                    : "Upload & Verify Document"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {progress && isBusy && <VerificationProgress progress={progress} />}

      {result && (
        <div className="space-y-6">
          <ReadinessScoreCard
            result={result}
            onReupload={handleReupload}
            onRetry={
              lastDocumentId
                ? () => retryVerification(lastDocumentId)
                : undefined
            }
            isRetrying={isVerifying}
          />

          <CheckBreakdown result={result} />

          <CorrectionAssistant result={result} />
        </div>
      )}
    </div>
  );
}
