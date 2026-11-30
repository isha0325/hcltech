"use client";

import React from "react";
import { CheckCircle2, AlertTriangle, HelpCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ConsistencyReport } from "@/types/verification";

interface ConsistencyMatrixProps {
  report: ConsistencyReport;
}

export function ConsistencyMatrix({ report }: ConsistencyMatrixProps) {
  return (
    <div className="space-y-4">
      {report.comparisons.map((comparison) => {
        const statusBadge =
          comparison.status === "MATCH" ? (
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" />
              MATCH
            </Badge>
          ) : comparison.status === "MISMATCH" ? (
            <Badge variant="destructive">
              <AlertTriangle className="h-3 w-3" />
              MISMATCH
            </Badge>
          ) : (
            <Badge variant="secondary">
              <HelpCircle className="h-3 w-3" />
              INSUFFICIENT DATA
            </Badge>
          );

        return (
          <Card key={comparison.field}>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{comparison.field}</CardTitle>
                  {comparison.note && (
                    <CardDescription className="mt-1 text-xs">
                      {comparison.note}
                    </CardDescription>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {typeof comparison.similarityScore === "number" && (
                    <span className="text-xs font-medium text-slate-500">
                      Similarity: {Math.round(comparison.similarityScore * 100)}%
                    </span>
                  )}
                  {statusBadge}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {comparison.values.map((entry) => (
                  <div
                    key={`${comparison.field}-${entry.documentId}`}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs"
                  >
                    <p className="font-semibold text-slate-900 truncate">
                      {entry.category}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {entry.documentName}
                    </p>
                    <p className="mt-2 font-mono text-xs text-slate-800">
                      {entry.value ?? (
                        <span className="italic text-slate-400">
                          Not present on document
                        </span>
                      )}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

