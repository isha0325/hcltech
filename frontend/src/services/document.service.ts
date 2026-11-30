import { apiRequest, uploadFormDataWithProgress } from "@/lib/api-client";
import { isMockModeEnabled } from "@/lib/utils";
import type { DocumentHistoryResponse, UploadDocumentResponse } from "@/types/api";
import type { DocumentCategoryId, DocumentItem } from "@/types/document";
import { mockStore } from "./mock-data";

export async function uploadDocument(
  file: File,
  category: DocumentCategoryId,
  options?: {
    token?: string | null;
    onProgress?: (percent: number) => void;
  }
): Promise<UploadDocumentResponse> {
  if (isMockModeEnabled()) {
    options?.onProgress?.(40);
    await new Promise((r) => setTimeout(r, 250));
    options?.onProgress?.(100);
    const created = mockStore.addDocument(file, category);
    return {
      success: true,
      documentId: created.id,
      fileName: created.fileName,
      category: created.category,
      message: "Document uploaded in development mock mode.",
    };
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("documentCategory", category);

  return uploadFormDataWithProgress<UploadDocumentResponse>(
    "/documents/upload",
    formData,
    {
      token: options?.token,
      onProgress: options?.onProgress,
    }
  );
}

export async function getDocumentHistory(
  token?: string | null
): Promise<DocumentItem[]> {
  if (isMockModeEnabled()) {
    await new Promise((r) => setTimeout(r, 200));
    return mockStore.getDocuments();
  }

  const response = await apiRequest<DocumentHistoryResponse | DocumentItem[]>(
    "/documents",
    { token }
  );

  if (Array.isArray(response)) {
    return response;
  }
  return response.documents ?? [];
}

