export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "http://localhost:5000/api";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code?: string;
  public readonly isNetworkError: boolean;
  public readonly isTimeout: boolean;

  constructor(
    message: string,
    options?: {
      status?: number;
      code?: string;
      isNetworkError?: boolean;
      isTimeout?: boolean;
    }
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = options?.status ?? 0;
    this.code = options?.code;
    this.isNetworkError = options?.isNetworkError ?? false;
    this.isTimeout = options?.isTimeout ?? false;
  }
}

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  token?: string | null;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { timeoutMs = 30000, token, headers, ...fetchOptions } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const mergedHeaders = new Headers(headers);
  if (token) {
    mergedHeaders.set("Authorization", `Bearer ${token}`);
  }
  if (
    !(fetchOptions.body instanceof FormData) &&
    !mergedHeaders.has("Content-Type")
  ) {
    mergedHeaders.set("Content-Type", "application/json");
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...fetchOptions,
      headers: mergedHeaders,
      signal: controller.signal,
    });

    const contentType = response.headers.get("content-type") ?? "";
    const isJson = contentType.includes("application/json");
    const payload = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      const errorMessage =
        typeof payload === "object" && payload !== null && "error" in payload
          ? String((payload as { error: unknown }).error)
          : typeof payload === "object" && payload !== null && "message" in payload
            ? String((payload as { message: unknown }).message)
            : `Request failed with status ${response.status}`;

      const errorCode =
        typeof payload === "object" && payload !== null && "code" in payload
          ? String((payload as { code: unknown }).code)
          : undefined;

      throw new ApiClientError(errorMessage, {
        status: response.status,
        code: errorCode,
      });
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiClientError(
        "The request timed out. Please verify the backend service is running and try again.",
        { isTimeout: true }
      );
    }
    throw new ApiClientError(
      "Unable to reach the verification backend. Please check that the Express server is running.",
      { isNetworkError: true }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export function uploadFormDataWithProgress<T>(
  endpoint: string,
  formData: FormData,
  options?: {
    token?: string | null;
    timeoutMs?: number;
    onProgress?: (percent: number) => void;
  }
): Promise<T> {
  const { token, timeoutMs = 45000, onProgress } = options ?? {};

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE_URL}${endpoint}`);
    xhr.timeout = timeoutMs;

    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      let parsed: unknown = null;
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        parsed = xhr.responseText;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(parsed as T);
        return;
      }

      const errorMessage =
        typeof parsed === "object" && parsed !== null && "error" in parsed
          ? String((parsed as { error: unknown }).error)
          : typeof parsed === "object" && parsed !== null && "message" in parsed
            ? String((parsed as { message: unknown }).message)
            : `Upload failed with status ${xhr.status}`;

      reject(
        new ApiClientError(errorMessage, {
          status: xhr.status,
        })
      );
    };

    xhr.ontimeout = () => {
      reject(
        new ApiClientError(
          "Document upload timed out. Please check your connection and try again.",
          { isTimeout: true }
        )
      );
    };

    xhr.onerror = () => {
      reject(
        new ApiClientError(
          "Network error while uploading to the verification backend. Ensure the Express server is running.",
          { isNetworkError: true }
        )
      );
    };

    xhr.send(formData);
  });
}

