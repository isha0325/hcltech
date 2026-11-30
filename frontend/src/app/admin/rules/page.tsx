"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Sliders, AlertCircle, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RuleBuilderForm } from "@/components/admin/rule-builder-form";
import { getDynamicRules } from "@/services/dashboard.service";
import { ApiClientError } from "@/lib/api-client";
import { formatDateTime } from "@/lib/utils";
import type { VerificationRule } from "@/types/rules";

export default function AdminRulesPage() {
  const [rules, setRules] = useState<VerificationRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRules = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getDynamicRules();
      setRules(data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Unable to load dynamic verification rules."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const handleRuleUpdated = (updated: VerificationRule) => {
    setRules((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dynamic Verification Rules
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure mandatory fields, expiry limits, and OpenCV thresholds per document category without code changes.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadRules} disabled={isLoading}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Rules
        </Button>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50/60">
          <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-semibold text-red-900">
                  Unable to Load Rules
                </p>
                <p className="text-xs text-red-700">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={loadRules}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-slate-500">
            Loading verification rules...
          </CardContent>
        </Card>
      ) : rules.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Sliders className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-900">
              No dynamic rules configured
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {rules.map((rule) => (
            <Card key={rule.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base">
                        {rule.categoryLabel}
                      </CardTitle>
                      <Badge variant={rule.isActive ? "success" : "secondary"}>
                        {rule.isActive ? "Active" : "Inactive"}
                      </Badge>
                      <Badge variant="outline">v{rule.version}</Badge>
                    </div>
                    <CardDescription className="mt-1 text-xs">
                      Last updated {formatDateTime(rule.updatedAt)}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {rule.definition.requiredVisualElements.map((el) => (
                    <Badge key={el} variant="secondary">
                      Visual: {el}
                    </Badge>
                  ))}
                  {rule.definition.acceptedSubtypes.map((sub) => (
                    <Badge key={sub} variant="outline">
                      Subtype: {sub}
                    </Badge>
                  ))}
                </div>

                <RuleBuilderForm rule={rule} onUpdated={handleRuleUpdated} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

