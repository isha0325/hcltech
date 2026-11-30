"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  ServerOff,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { getDashboardStats } from "@/services/dashboard.service";
import { ApiClientError } from "@/lib/api-client";
import { formatDateTime, isMockModeEnabled } from "@/lib/utils";
import type { DashboardStats } from "@/types/api";
import type { DocumentRecordStatus } from "@/types/document";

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

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const mockMode = isMockModeEnabled();

  const loadStats = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch (err) {
      setStats(null);
      setError(err instanceof ApiClientError ? err : new ApiClientError("Unable to load dashboard statistics."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Document Quality Guardian
            </h1>
            {mockMode && (
              <Badge variant="warning">Development Mock Data</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Pre-submission document verification with vision classification, OpenCV, and rule checks.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button asChild size="lg">
            <Link href="/onboarding">
              <UploadCloud className="h-4 w-4" />
              Upload Document
            </Link>
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50/60">
          <CardContent className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ServerOff className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-semibold text-red-900">
                  {error.status === 401 ? "Sign-in required" : error.isNetworkError ? "Backend Connection Unavailable" : "Dashboard unavailable"}
                </p>
                <p className="mt-0.5 text-xs text-red-700">
                  {error.status === 401 ? "Please sign in again to load your dashboard." : error.message}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" size="sm" onClick={loadStats}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
              <Button asChild size="sm">
                {error.status === 401 ? <Link href="/sign-in">Sign in</Link> : <Link href="/onboarding">Go to Upload</Link>}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-6">
              <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
              <div className="mt-3 h-8 w-16 animate-pulse rounded bg-slate-200" />
            </Card>
          ))}
        </div>
      )}

      {!isLoading && stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium">
                  <span>Documents Uploaded</span>
                  <FileText className="h-4 w-4 text-slate-400" />
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-slate-900">
                  {stats.totalUploaded}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Total submissions in session
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium">
                  <span>Documents Verified</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-emerald-700">
                  {stats.verifiedCount}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {stats.acceptedCount} accepted cleanly
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium">
                  <span>Requiring Attention</span>
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-amber-700">
                  {stats.requiresAttentionCount}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {stats.reviewCount} review &middot; {stats.rejectedCount} rejected
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="text-xs font-medium">
                  Onboarding Progress
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <p className="text-3xl font-bold text-indigo-700">
                    {stats.onboardingProgressPercent}%
                  </p>
                  <span className="text-xs text-slate-500">
                    {stats.completedCategoriesCount}/{stats.requiredCategoriesCount} docs
                  </span>
                </div>
                <Progress value={stats.onboardingProgressPercent} />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Verification Activity</CardTitle>
                <CardDescription>
                  Latest documents analyzed by the verification pipeline
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/documents">
                  View All
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {stats.recentActivity.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 py-10 text-center">
                  <FileText className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-slate-900">
                    No documents verified yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Upload your first onboarding document to see real-time quality and compliance checks.
                  </p>
                  <Button asChild size="sm" className="mt-4">
                    <Link href="/onboarding">Upload First Document</Link>
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {stats.recentActivity.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {doc.fileName}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>{doc.categoryLabel}</span>
                          <span>&middot;</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDateTime(doc.uploadedAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {doc.readinessScore !== null && (
                          <span className="text-sm font-semibold text-slate-700">
                            {doc.readinessScore}/100
                          </span>
                        )}
                        <StatusBadge status={doc.status} />
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/documents/${doc.id}`}>Details</Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
