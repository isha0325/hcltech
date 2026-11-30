"use client";

import React from "react";
import { Lightbulb, AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CorrectionItem, VerificationResult } from "@/types/verification";

interface CorrectionAssistantProps {
  result: VerificationResult;
}

export function CorrectionAssistant({ result }: CorrectionAssistantProps) {
  const items: CorrectionItem[] = [...result.correctionGuidance];

  if (items.length === 0) {
    const { documentClassification, imageQuality, informationValidation } =
      result.checks;

    if (documentClassification.status !== "PASS" && documentClassification.guidance) {
      items.push({
        id: "auto-class",
        checkType: "classification",
        severity: documentClassification.status === "FAIL" ? "critical" : "warning",
        title: "Document Category Mismatch",
        ...documentClassification.guidance,
      });
    }
    if (imageQuality.status !== "PASS" && imageQuality.guidance) {
      items.push({
        id: "auto-qual",
        checkType: "quality",
        severity: imageQuality.status === "FAIL" ? "critical" : "warning",
        title: "Image Quality Issue",
        ...imageQuality.guidance,
      });
    }
    if (informationValidation.status !== "PASS" && informationValidation.guidance) {
      items.push({
        id: "auto-info",
        checkType: "information",
        severity: informationValidation.status === "FAIL" ? "critical" : "warning",
        title: "Missing or Expired Information",
        ...informationValidation.guidance,
      });
    }
  }

  if (items.length === 0 && result.status === "ACCEPTED") {
    return (
      <Card className="border-emerald-200 bg-emerald-50/40">
        <CardContent className="flex items-center gap-3 py-5">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="text-sm font-semibold text-emerald-900">
              No Corrections Needed
            </p>
            <p className="text-xs text-emerald-700">
              All classification, OpenCV quality, and OCR rule checks passed cleanly.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Lightbulb className="h-4 w-4" />
          </div>
          <div>
            <CardTitle>Correction Guidance</CardTitle>
            <CardDescription>
              Actionable steps to resolve issues before final submission
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {items.map((item) => {
          const isCritical = item.severity === "critical";
          return (
            <div
              key={item.id}
              className={
                isCritical
                  ? "rounded-xl border border-red-200 bg-red-50/50 p-4"
                  : "rounded-xl border border-amber-200 bg-amber-50/50 p-4"
              }
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isCritical ? (
                    <AlertCircle className="h-4 w-4 text-red-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                  )}
                  <h4 className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </h4>
                </div>
                <Badge variant={isCritical ? "destructive" : "warning"}>
                  {isCritical ? "Critical" : "Warning"}
                </Badge>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded-lg bg-white/80 p-3 border border-slate-200/70">
                  <p className="font-semibold text-slate-800">What went wrong</p>
                  <p className="mt-1 text-slate-600 leading-relaxed">
                    {item.whatWentWrong}
                  </p>
                </div>
                <div className="rounded-lg bg-white/80 p-3 border border-slate-200/70">
                  <p className="font-semibold text-slate-800">Why it matters</p>
                  <p className="mt-1 text-slate-600 leading-relaxed">
                    {item.whyItMatters}
                  </p>
                </div>
                <div className="rounded-lg bg-white/80 p-3 border border-slate-200/70">
                  <p className="font-semibold text-indigo-700">How to fix it</p>
                  <p className="mt-1 text-slate-700 leading-relaxed">
                    {item.howToFix}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
