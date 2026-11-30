"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  UploadCloud,
  RefreshCw,
  AlertCircle,
  ArrowRight,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getDocumentHistory } from "@/services/document.service";
import { ApiClientError } from "@/lib/api-client";
import { formatBytes, formatDateTime } from "@/lib/utils";
import type { DocumentItem, DocumentRecordStatus } from "@/types/document";

function StatusBadge({ status }: { status: DocumentRecordStatus }) {
  switch (status) {
    case "ACCEPTED":
      return <Badge variant="success">ACCEPTED</Badge>;
    case "REVIEW":
      return <Badge variant="warning">REVIEW</Badge>;
    case "REJECTED":
      return <Badge variant="destructive">REJECTED</Badge>;
    case "PROCESSING":
      return <Badge variant="default">PROCESSING</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

export default function DocumentHistoryPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await getDocumentHistory();
      setDocuments(list);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Unable to load document history from backend."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Document History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review previously uploaded onboarding documents, readiness scores, and verification breakdowns.
          </p>
        </div>

        <Button asChild>
          <Link href="/onboarding">
            <UploadCloud className="h-4 w-4" />
            Upload New Document
          </Link>
        </Button>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50/60">
          <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-semibold text-red-900">
                  Unable to Load History
                </p>
                <p className="text-xs text-red-700">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={loadHistory}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Submitted Documents</CardTitle>
          <CardDescription>
            {isLoading
              ? "Fetching records..."
              : `${documents.length} document${documents.length === 1 ? "" : "s"} found`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 w-full animate-pulse rounded-lg bg-slate-100"
                />
              ))}
            </div>
          ) : documents.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 py-12 text-center">
              <FileText className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-900">
                No documents uploaded yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Upload a document to run pre-submission verification.
              </p>
              <Button asChild size="sm" className="mt-4">
                <Link href="/onboarding">Upload Document</Link>
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="pb-3 pr-4">Document</th>
                    <th className="pb-3 pr-4">Category</th>
                    <th className="pb-3 pr-4">Upload Date</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4">Readiness Score</th>
                    <th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-slate-900">{doc.fileName}</p>
                        <p className="text-xs text-slate-500">
                          {formatBytes(doc.fileSize)}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-slate-700">
                        {doc.categoryLabel}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-500 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDateTime(doc.uploadedAt)}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge status={doc.status} />
                      </td>
                      <td className="py-3.5 pr-4 font-semibold text-slate-800">
                        {doc.readinessScore !== null ? `${doc.readinessScore}/100` : "—"}
                      </td>
                      <td className="py-3.5 text-right">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/documents/${doc.id}`}>
                            View Details
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

