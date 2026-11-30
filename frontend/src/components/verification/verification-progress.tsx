"use client";

import React from "react";
import {
  UploadCloud,
  ScanEye,
  FileSearch,
  Sparkles,
  ShieldCheck,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { VerificationProgressState } from "@/types/verification";

interface VerificationProgressProps {
  progress: VerificationProgressState;
}

const PIPELINE_STAGES = [
  {
    id: "uploading",
    label: "Uploading Document",
    sublabel: "Secure transfer to backend",
    icon: UploadCloud,
  },
  {
    id: "quality_check",
    label: "Image Quality Check",
    sublabel: "OpenCV blur, lighting, crop",
    icon: ScanEye,
  },
  {
    id: "text_extraction",
    label: "Text Extraction",
    sublabel: "Tesseract OCR parsing",
    icon: FileSearch,
  },
  {
    id: "classification",
    label: "Document Classification",
    sublabel: "Gemini Vision category match",
    icon: Sparkles,
  },
  {
    id: "final_verification",
    label: "Final Verification",
    sublabel: "Rule validation & readiness score",
    icon: ShieldCheck,
  },
] as const;

export function VerificationProgress({ progress }: VerificationProgressProps) {
  const isUploading = progress.stage === "uploading" && progress.uploadPercent < 100;
  const isDone = progress.stage === "final_verification" && !progress.isIndeterminateBackendWait;

  return (
    <Card className="border-indigo-200 bg-white">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
            Verification in Progress
          </CardTitle>
          <span className="text-xs font-medium text-indigo-700">
            {isUploading ? `${progress.uploadPercent}% uploaded` : "Processing on backend"}
          </span>
        </div>
        <p className="text-sm text-slate-600">{progress.message}</p>
      </CardHeader>

      <CardContent className="space-y-5">
        <Progress
          value={isUploading ? progress.uploadPercent : 100}
          indicatorClassName={
            progress.isIndeterminateBackendWait ? "animate-pulse" : undefined
          }
        />

        <div className="grid gap-2.5 sm:grid-cols-5">
          {PIPELINE_STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const uploadDone = idx === 0 && !isUploading;
            const backendActive = idx > 0 && idx < 4 && progress.isIndeterminateBackendWait;
            const allDone = isDone;

            return (
              <div
                key={stage.id}
                className={cn(
                  "rounded-lg border p-3 transition-colors",
                  uploadDone || allDone
                    ? "border-emerald-200 bg-emerald-50/60"
                    : backendActive || (idx === 0 && isUploading)
                    ? "border-indigo-200 bg-indigo-50/70"
                    : "border-slate-200 bg-slate-50/60"
                )}
              >
                <div className="flex items-center justify-between">
                  <Icon
                    className={cn(
                      "h-4 w-4",
                      uploadDone || allDone
                        ? "text-emerald-600"
                        : backendActive || (idx === 0 && isUploading)
                        ? "text-indigo-600"
                        : "text-slate-400"
                    )}
                  />
                  {(uploadDone || allDone) && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  )}
                  {(backendActive || (idx === 0 && isUploading)) && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                  )}
                </div>
                <p className="mt-2 text-xs font-semibold text-slate-900">
                  {stage.label}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {stage.sublabel}
                </p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

