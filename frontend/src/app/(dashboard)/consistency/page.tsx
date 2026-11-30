"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { GitCompare, AlertCircle, RefreshCw, UploadCloud } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConsistencyMatrix } from "@/components/verification/consistency-matrix";
import { getConsistencyReport } from "@/services/verification.service";
import { ApiClientError } from "@/lib/api-client";
import { formatDateTime } from "@/lib/utils";
import type { ConsistencyReport } from "@/types/verification";

export default function ConsistencyPage() {
  const [report, setReport] = useState<ConsistencyReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getConsistencyReport();
      setReport(data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Unable to load cross-document consistency report."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Cross-Document Consistency
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Backend comparison of Name, Date of Birth, Address, and Identification Numbers across your uploaded documents.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadReport} disabled={isLoading}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Check
        </Button>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50/60">
          <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-semibold text-red-900">
                  Consistency Check Unavailable
                </p>
                <p className="text-xs text-red-700">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={loadReport}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {isLoading && (
        <Card>
          <CardContent className="py-12 text-center text-sm text-slate-500">
            Loading cross-document comparison...
          </CardContent>
        </Card>
      )}

      {!isLoading && report && (
        <>
          <Card>
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <GitCompare className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>Session Consistency Summary</CardTitle>
                  <CardDescription>
                    {report.documentsCompared} documents compared &middot; Last checked{" "}
                    {formatDateTime(report.lastCheckedAt)}
                  </CardDescription>
                </div>
              </div>
              <Badge
                variant={
                  report.overallStatus === "CONSISTENT"
                    ? "success"
                    : report.overallStatus === "DISCREPANCY_FOUND"
                    ? "destructive"
                    : "secondary"
                }
              >
                {report.overallStatus}
              </Badge>
            </CardHeader>
          </Card>

          {report.documentsCompared < 2 ? (
            <Card>
              <CardContent className="py-10 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  At least 2 verified documents are needed for comparison
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Upload another onboarding document to compare identity fields across submissions.
                </p>
                <Button asChild size="sm" className="mt-4">
                  <Link href="/onboarding">
                    <UploadCloud className="h-4 w-4" />
                    Upload Another Document
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <ConsistencyMatrix report={report} />
          )}
        </>
      )}
    </div>
  );
}

