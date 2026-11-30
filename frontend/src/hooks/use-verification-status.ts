"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiClientError } from "@/lib/api-client";
import { getVerificationResult } from "@/services/verification.service";
import type { VerificationResult } from "@/types/verification";

export function useVerificationStatus(
  documentId: string | null,
  getToken?: () => Promise<string | null>
) {
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(documentId));
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    if (!documentId) return;
    setIsLoading(true);
    setError(null);
    try {
      const token = getToken ? await getToken() : null;
      const data = await getVerificationResult(documentId, token);
      setResult(data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Unable to load verification result."
      );
    } finally {
      setIsLoading(false);
    }
  }, [documentId, getToken]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  return { result, isLoading, error, refetch: fetchStatus };
}

