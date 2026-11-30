"use client";

import React from "react";
import {
  Sparkles,
  ScanEye,
  FileCheck2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CheckOutcome, VerificationResult } from "@/types/verification";

interface CheckBreakdownProps {
  result: VerificationResult;
}

function OutcomeBadge({ outcome }: { outcome: CheckOutcome }) {
  if (outcome === "PASS") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" />
        PASS
      </Badge>
    );
  }
  if (outcome === "WARNING") {
    return (
      <Badge variant="warning">
        <AlertTriangle className="h-3 w-3" />
        WARNING
      </Badge>
    );
  }
  return (
    <Badge variant="destructive">
      <XCircle className="h-3 w-3" />
      FAIL
    </Badge>
  );
}

export function CheckBreakdown({ result }: CheckBreakdownProps) {
  const { documentClassification, imageQuality, informationValidation } =
    result.checks;

  const extractedEntries = Object.entries(
    informationValidation.extractedFields ?? {}
  );

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {/* 1. Wrong Document Detection (AI - Gemini Vision) */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm">Wrong Document Detection</CardTitle>
                <CardDescription className="text-xs">
                  AI document classification
                </CardDescription>
              </div>
            </div>
            <OutcomeBadge outcome={documentClassification.status} />
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Requested Category</span>
              <span className="font-semibold text-slate-900">
                {documentClassification.requestedCategory}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">AI-Detected Category</span>
              <span className="font-semibold text-slate-900">
                {documentClassification.detectedCategory}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Category Match</span>
              <span
                className={
                  documentClassification.status === "WARNING" ? "font-semibold text-amber-700" : documentClassification.matches
                    ? "font-semibold text-emerald-700"
                    : "font-semibold text-red-700"
                }
              >
                {documentClassification.status === "WARNING" ? "Unverified" : documentClassification.matches ? "Matched" : "Mismatch"}
              </span>
            </div>
            {typeof documentClassification.confidence === "number" && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Confidence</span>
                <span className="font-medium text-slate-800">
                  {Math.round(documentClassification.confidence * 100)}%
                </span>
              </div>
            )}
          </div>

          {(documentClassification.explanation || documentClassification.message) && (
            <p className="text-xs leading-relaxed text-slate-600">
              {documentClassification.explanation ?? documentClassification.message}
            </p>
          )}
        </CardContent>
      </Card>

      {/* 2. Blurry / Poor-Quality Detection (Non-AI - OpenCV) */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <ScanEye className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm">Image Quality Check</CardTitle>
                <CardDescription className="text-xs">
                  Non-AI &middot; Python + OpenCV
                </CardDescription>
              </div>
            </div>
            <OutcomeBadge outcome={imageQuality.status} />
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Blur Detection</span>
              <OutcomeBadge outcome={imageQuality.blur} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Brightness</span>
              <OutcomeBadge outcome={imageQuality.brightness} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Contrast</span>
              <OutcomeBadge outcome={imageQuality.contrast} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Resolution</span>
              <OutcomeBadge outcome={imageQuality.resolution} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Cropping / Borders</span>
              <OutcomeBadge outcome={imageQuality.cropping} />
            </div>
          </div>

          {imageQuality.message && (
            <p className="text-xs leading-relaxed text-slate-600">
              {imageQuality.message}
            </p>
          )}

          {imageQuality.instructions.length > 0 && (
            <ul className="space-y-1 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5 list-disc list-inside">
              {imageQuality.instructions.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* 3. Missing / Expired Information (Non-AI - Tesseract OCR + Rules) */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <FileCheck2 className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm">Missing &amp; Expired Info</CardTitle>
                <CardDescription className="text-xs">
                  Non-AI &middot; Tesseract OCR + Rules
                </CardDescription>
              </div>
            </div>
            <OutcomeBadge outcome={informationValidation.status} />
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Date Validation</span>
              <OutcomeBadge outcome={informationValidation.dateValidation} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Expiry Status</span>
              <Badge
                variant={
                  informationValidation.expiryStatus === "EXPIRED"
                    ? "destructive"
                    : informationValidation.expiryStatus === "VALID"
                    ? "success"
                    : "secondary"
                }
              >
                {informationValidation.expiryStatus.replaceAll("_", " ")}
              </Badge>
            </div>
            {informationValidation.expiryDate && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Expiry Date</span>
                <span className="font-medium text-slate-900">
                  {informationValidation.expiryDate}
                </span>
              </div>
            )}
          </div>

          {informationValidation.status !== "PASS" && informationValidation.message && (
            <p className="text-xs leading-relaxed text-slate-600">{informationValidation.message}</p>
          )}
          {informationValidation.missingFields.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-red-800">
                Missing Mandatory Fields
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {informationValidation.missingFields.map((field) => (
                  <Badge key={field} variant="destructive">
                    {field}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {extractedEntries.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Extracted Fields
              </p>
              <div className="rounded-lg border border-slate-100 divide-y divide-slate-100 text-xs">
                {extractedEntries.map(([key, val]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5"
                  >
                    <span className="text-slate-500">{key}</span>
                    <span className="font-medium text-slate-900 text-right truncate max-w-[160px]">
                      {val ?? "Not detected"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

