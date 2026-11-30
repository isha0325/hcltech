"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardCheck, AlertCircle, RefreshCw, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ReviewActionPanel } from "@/components/admin/review-action-panel";
import { getAdminReviewQueue } from "@/services/dashboard.service";
import { ApiClientError } from "@/lib/api-client";
import { formatDateTime } from "@/lib/utils";
import type { AdminReviewItem } from "@/types/rules";

export default function AdminReviewQueuePage() {
  const [items, setItems] = useState<AdminReviewItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getAdminReviewQueue();
      setItems(data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Unable to load admin review queue."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleActionComplete = (
    reviewId: string,
    action: "APPROVE" | "REJECT" | "REQUEST_REUPLOAD",
    notes: string
  ) => {
    setItems((prev) =>
      prev.map((item) =>
        item.reviewId === reviewId
          ? { ...item, reviewerAction: action, reviewNotes: notes }
          : item
      )
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Manual Review Queue
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Inspect flagged documents (score 50–84 or suspicious warnings) and record reviewer decisions.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadQueue} disabled={isLoading}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Queue
        </Button>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50/60">
          <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-semibold text-red-900">
                  Review Queue Unavailable
                </p>
                <p className="text-xs text-red-700">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={loadQueue}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-slate-500">
            Loading review queue...
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <ClipboardCheck className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-900">
              No documents awaiting manual review
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Documents with readiness scores between 50 and 84 will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item.reviewId}>
              <CardHeader className="pb-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-base">{item.fileName}</CardTitle>
                      <Badge variant="warning">
                        Score: {item.readinessScore}/100
                      </Badge>
                      {item.reviewerAction && (
                        <Badge variant="default">
                          Decision: {item.reviewerAction}
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="mt-1 text-xs">
                      {item.category} &middot; Submitted{" "}
                      {formatDateTime(item.submittedAt)}
                      {item.customerEmail ? ` · ${item.customerEmail}` : ""}
                    </CardDescription>
                  </div>

                  <Button asChild variant="outline" size="sm">
                    <Link href={`/documents/${item.documentId}`}>
                      Inspect Verification
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {item.warnings.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <p className="text-xs font-semibold text-amber-900">
                      Verification Warnings
                    </p>
                    <ul className="mt-1.5 list-disc list-inside space-y-1 text-xs text-amber-800">
                      {item.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {!item.reviewerAction ? (
                  <ReviewActionPanel
                    reviewId={item.reviewId}
                    onActionComplete={handleActionComplete}
                  />
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                    <span className="font-semibold">Recorded Decision:</span>{" "}
                    {item.reviewerAction}
                    {item.reviewNotes ? ` — "${item.reviewNotes}"` : ""}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

