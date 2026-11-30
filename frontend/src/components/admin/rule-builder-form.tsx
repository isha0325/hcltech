"use client";

import React, { useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateDynamicRule } from "@/services/dashboard.service";
import { ApiClientError } from "@/lib/api-client";
import type { VerificationRule } from "@/types/rules";

interface RuleBuilderFormProps {
  rule: VerificationRule;
  onUpdated: (updated: VerificationRule) => void;
}

export function RuleBuilderForm({ rule, onUpdated }: RuleBuilderFormProps) {
  const [requiredFieldsText, setRequiredFieldsText] = useState(
    rule.definition.requiredFields.join(", ")
  );
  const [maxAgeDays, setMaxAgeDays] = useState<string>(
    rule.definition.validityMaxAgeDays !== null
      ? String(rule.definition.validityMaxAgeDays)
      : ""
  );
  const [minBlurVariance, setMinBlurVariance] = useState<string>(
    String(rule.definition.qualityThresholds.minBlurVariance)
  );
  const [isActive, setIsActive] = useState(rule.isActive);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setSavedNotice(false);

    const parsedFields = requiredFieldsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const updated = await updateDynamicRule(
        rule.id,
        {
          ...rule.definition,
          requiredFields: parsedFields,
          validityMaxAgeDays: maxAgeDays ? Number(maxAgeDays) : null,
          qualityThresholds: {
            ...rule.definition.qualityThresholds,
            minBlurVariance: Number(minBlurVariance) || 100,
          },
        },
        isActive
      );
      onUpdated(updated);
      setSavedNotice(true);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to save dynamic rule."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4 border-t border-slate-100 pt-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700">
            Required Fields (comma-separated)
          </label>
          <input
            type="text"
            value={requiredFieldsText}
            onChange={(e) => setRequiredFieldsText(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Max Age (Days, optional)
          </label>
          <input
            type="number"
            min={0}
            value={maxAgeDays}
            onChange={(e) => setMaxAgeDays(e.target.value)}
            placeholder="No limit"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-40">
            <label className="block text-xs font-medium text-slate-700">
              Min Blur Variance
            </label>
            <input
              type="number"
              min={10}
              value={minBlurVariance}
              onChange={(e) => setMinBlurVariance(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <label className="mt-4 flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Rule Active
          </label>
        </div>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="text-xs font-medium text-emerald-700">
              Saved!
            </span>
          )}
          {error && <span className="text-xs text-red-600">{error}</span>}
          <Button type="submit" size="sm" disabled={isSaving}>
            <Save className="h-3.5 w-3.5" />
            {isSaving ? "Saving..." : "Update Rule"}
          </Button>
        </div>
      </div>
    </form>
  );
}

