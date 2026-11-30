"use client";

import React, { useState } from "react";
import { CheckCircle2, XCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { submitAdminReviewAction } from "@/services/dashboard.service";
import { ApiClientError } from "@/lib/api-client";

interface ReviewActionPanelProps {
  reviewId: string;
  onActionComplete: (
    reviewId: string,
    action: "APPROVE" | "REJECT" | "REQUEST_REUPLOAD",
    notes: string
  ) => void;
}

export function ReviewActionPanel({
  reviewId,
  onActionComplete,
}: ReviewActionPanelProps) {
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAction = async (
    action: "APPROVE" | "REJECT" | "REQUEST_REUPLOAD"
  ) => {
    setIsSubmitting(true);
    setError(null);
    try {
      await submitAdminReviewAction(reviewId, action, notes);
      onActionComplete(reviewId, action, notes);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to submit review decision."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-3 border-t border-slate-100 pt-4">
      <div>
        <label
          htmlFor={`notes-${reviewId}`}
          className="block text-xs font-medium text-slate-700"
        >
          Reviewer Notes
        </label>
        <textarea
          id={`notes-${reviewId}`}
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add reason or instructions for audit trail..."
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={isSubmitting}
          onClick={() => handleAction("APPROVE")}
          className="bg-emerald-600 hover:bg-emerald-700"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Approve
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isSubmitting}
          onClick={() => handleAction("REQUEST_REUPLOAD")}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Request Re-upload
        </Button>
        <Button
          type="button"
          size="sm"
          variant="destructive"
          disabled={isSubmitting}
          onClick={() => handleAction("REJECT")}
        >
          <XCircle className="h-3.5 w-3.5" />
          Reject
        </Button>
      </div>
    </div>
  );
}

