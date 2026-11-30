"use client";

import { useCallback, useState } from "react";
import { ApiClientError } from "@/lib/api-client";
import { uploadDocument } from "@/services/document.service";
import { verifyDocument } from "@/services/verification.service";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  type DocumentCategoryId,
} from "@/types/document";
import type {
  VerificationProgressState,
  VerificationResult,
} from "@/types/verification";

export interface UseDocumentUploadState {
  isUploading: boolean;
  isVerifying: boolean;
  progress: VerificationProgressState | null;
  error: string | null;
  lastDocumentId: string | null;
  result: VerificationResult | null;
}

export function validateUploadFile(file: File): string | null {
  const isAllowedType = (ALLOWED_MIME_TYPES as readonly string[]).includes(
    file.type
  );
  if (!isAllowedType) {
    return "Unsupported file type. Please upload a JPEG, PNG, or PDF file.";
  }
  if (file.size === 0) {
    return "The selected file is empty. Please choose a valid document.";
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return "File size exceeds the 10 MB limit. Please compress or resize your file.";
  }
  return null;
}

export function useDocumentUpload(getToken?: () => Promise<string | null>) {
  const [state, setState] = useState<UseDocumentUploadState>({
    isUploading: false,
    isVerifying: false,
    progress: null,
    error: null,
    lastDocumentId: null,
    result: null,
  });

  const reset = useCallback(() => {
    setState({
      isUploading: false,
      isVerifying: false,
      progress: null,
      error: null,
      lastDocumentId: null,
      result: null,
    });
  }, []);

  const submitAndVerify = useCallback(
    async (file: File, category: DocumentCategoryId) => {
      const validationError = validateUploadFile(file);
      if (validationError) {
        setState((prev) => ({ ...prev, error: validationError }));
        return null;
      }

      setState({
        isUploading: true,
        isVerifying: false,
        progress: {
          stage: "uploading",
          uploadPercent: 0,
          message: "Uploading document securely to backend...",
          isIndeterminateBackendWait: false,
        },
        error: null,
        lastDocumentId: null,
        result: null,
      });

      try {
        const token = getToken ? await getToken() : null;

        const uploadResponse = await uploadDocument(file, category, {
          token,
          onProgress: (percent) => {
            setState((prev) => ({
              ...prev,
              progress: {
                stage: "uploading",
                uploadPercent: percent,
                message:
                  percent < 100
                    ? `Uploading document (${percent}%)...`
                    : "Upload complete. Starting verification pipeline...",
                isIndeterminateBackendWait: percent >= 100,
              },
            }));
          },
        });

        const documentId = uploadResponse.documentId;

        setState((prev) => ({
          ...prev,
          isUploading: false,
          isVerifying: true,
          lastDocumentId: documentId,
          progress: {
            stage: "quality_check",
            uploadPercent: 100,
            message:
              "Running OpenCV image quality, Tesseract OCR, and Gemini Vision classification on the backend...",
            isIndeterminateBackendWait: true,
          },
        }));

        const verificationResult = await verifyDocument(documentId, token);

        setState({
          isUploading: false,
          isVerifying: false,
          progress: {
            stage: "final_verification",
            uploadPercent: 100,
            message: "Verification complete.",
            isIndeterminateBackendWait: false,
          },
          error: null,
          lastDocumentId: documentId,
          result: verificationResult,
        });

        return verificationResult;
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "An unexpected error occurred during document verification.";

        setState((prev) => ({
          ...prev,
          isUploading: false,
          isVerifying: false,
          progress: null,
          error: message,
        }));
        return null;
      }
    },
    [getToken]
  );

  const retryVerification = useCallback(
    async (documentId: string) => {
      setState((prev) => ({
        ...prev,
        isVerifying: true,
        error: null,
        progress: {
          stage: "quality_check",
          uploadPercent: 100,
          message: "Re-running backend verification checks...",
          isIndeterminateBackendWait: true,
        },
      }));

      try {
        const token = getToken ? await getToken() : null;
        const result = await verifyDocument(documentId, token);
        setState((prev) => ({
          ...prev,
          isVerifying: false,
          progress: {
            stage: "final_verification",
            uploadPercent: 100,
            message: "Verification complete.",
            isIndeterminateBackendWait: false,
          },
          result,
        }));
        return result;
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Retry failed. Please try again.";
        setState((prev) => ({
          ...prev,
          isVerifying: false,
          progress: null,
          error: message,
        }));
        return null;
      }
    },
    [getToken]
  );

  return {
    ...state,
    submitAndVerify,
    retryVerification,
    reset,
  };
}

