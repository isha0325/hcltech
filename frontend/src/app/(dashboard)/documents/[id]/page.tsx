"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ReadinessScoreCard } from "@/components/verification/readiness-score-card";
import { CheckBreakdown } from "@/components/verification/check-breakdown";
import { CorrectionAssistant } from "@/components/verification/correction-assistant";
import { useVerificationStatus } from "@/hooks/use-verification-status";

export default function DocumentVerificationDetailPage() {
  const params = useParams<{ id: string }>();
  const documentId = params?.id ?? null;

  const { result, isLoading, error, refetch } = useVerificationStatus(documentId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/documents">
            <ArrowLeft className="h-4 w-4" />
            Back to Document History
          </Link>
        </Button>
      </div>

      {isLoading && (
        <Card>
          <CardContent className="flex items-center justify-center gap-3 py-16 text-sm text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            Loading verification results...
          </CardContent>
        </Card>
      )}

      {error && !isLoading && (
        <Card className="border-red-200 bg-red-50/60">
          <CardContent className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-semibold text-red-900">
                  Failed to Load Verification Result
                </p>
                <p className="mt-0.5 text-xs text-red-700">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={refetch}>
              <RefreshCw className="h-3.5 w-3.5" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      )}

      {result && !isLoading && (
        <div className="space-y-6">
          <ReadinessScoreCard result={result} onRetry={refetch} />
          <CheckBreakdown result={result} />
          <CorrectionAssistant result={result} />
        </div>
      )}
    </div>
  );
}

