"use client";

import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  UploadCloud,
  RefreshCw,
  ArrowLeft,
  Clock,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn, formatDateTime } from "@/lib/utils";
import { getCategoryLabel } from "@/types/document";
import type { VerificationResult } from "@/types/verification";

interface ReadinessScoreCardProps {
  result: VerificationResult;
  onReupload?: () => void;
  onRetry?: () => void;
  isRetrying?: boolean;
}

export function ReadinessScoreCard({
  result,
  onReupload,
  onRetry,
  isRetrying = false,
}: ReadinessScoreCardProps) {
  const score = Math.max(0, Math.min(100, Math.round(result.readinessScore)));

  const statusConfig = {
    ACCEPTED: {
      label: "ACCEPTED",
      title: "Ready for Submission",
      description:
        "Score >= 85 with no critical or suspicious flags. This document meets onboarding requirements.",
      badgeVariant: "success" as const,
      borderClass: "border-emerald-200",
      bgAccent: "bg-emerald-50/70",
      scoreColor: "text-emerald-700",
      barColor: "bg-emerald-600",
      Icon: CheckCircle2,
    },
    REVIEW: {
      label: "REVIEW",
      title: "Manual Review Recommended",
      description:
        "Score between 50 and 84, or borderline OCR/warnings detected. You may fix the warnings or submit for manual review.",
      badgeVariant: "warning" as const,
      borderClass: "border-amber-200",
      bgAccent: "bg-amber-50/70",
      scoreColor: "text-amber-700",
      barColor: "bg-amber-500",
      Icon: AlertTriangle,
    },
    REJECTED: {
      label: "REJECTED",
      title: "Action Required Before Submission",
      description:
        result.checks.imageQuality.status === "FAIL" ? "The image failed the quality check. Follow the image guidance below and upload a clearer copy." :
        result.checks.documentClassification.status === "FAIL" ? "The document does not match the requested category. Check the category and upload the correct document." :
        result.checks.informationValidation.dateValidation === "FAIL" ? "The document failed its validity check. Review the dates below and upload a current document." :
        `The readiness score is ${score}/100. Review the flagged checks before re-uploading.`,
      badgeVariant: "destructive" as const,
      borderClass: "border-red-200",
      bgAccent: "bg-red-50/70",
      scoreColor: "text-red-700",
      barColor: "bg-red-600",
      Icon: XCircle,
    },
  }[result.status];

  const { Icon } = statusConfig;

  return (
    <Card className={cn("overflow-hidden border", statusConfig.borderClass)}>
      <div
        className={cn(
          "border-b px-5 py-4 sm:px-6",
          statusConfig.bgAccent,
          statusConfig.borderClass
        )}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Icon className={cn("mt-0.5 h-6 w-6 shrink-0", statusConfig.scoreColor)} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-slate-900">
                  {statusConfig.title}
                </h2>
                <Badge variant={statusConfig.badgeVariant}>
                  {statusConfig.label}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                {result.fileName} &middot; {getCategoryLabel(result.category)}
              </p>
            </div>
          </div>

          <div className="flex items-baseline gap-1.5 sm:text-right">
            <span className={cn("text-4xl font-bold tracking-tight", statusConfig.scoreColor)}>
              {score}
            </span>
            <span className="text-sm font-medium text-slate-500">/ 100</span>
          </div>
        </div>
      </div>

      <CardContent className="space-y-5 pt-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Document Readiness Score</span>
            <span className="font-medium">{score}%</span>
          </div>
          <Progress value={score} indicatorClassName={statusConfig.barColor} />
          <p className="text-xs text-slate-600">{statusConfig.description}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            <span>Verified {formatDateTime(result.verifiedAt)}</span>
            {result.processingTimeMs ? (
              <span>&middot; {(result.processingTimeMs / 1000).toFixed(2)}s</span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onReupload ? (
              <Button type="button" onClick={onReupload} size="sm">
                <UploadCloud className="h-4 w-4" />
                Re-upload Document
              </Button>
            ) : (
              <Button asChild size="sm">
                <Link href="/onboarding">
                  <UploadCloud className="h-4 w-4" />
                  Re-upload Document
                </Link>
              </Button>
            )}

            {onRetry && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isRetrying}
                onClick={onRetry}
              >
                <RefreshCw className={cn("h-4 w-4", isRetrying && "animate-spin")} />
                Try Again
              </Button>
            )}

            <Button asChild variant="ghost" size="sm">
              <Link href="/">
                <ArrowLeft className="h-4 w-4" />
                Return to Dashboard
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
