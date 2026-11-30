import { isClerkConfigured } from "./utils";

async function requestToken(token?: string | null) {
  if (token || !isClerkConfigured()) return token;
  const browser = typeof window === "undefined" ? undefined :
    window as Window & { Clerk?: { session?: { getToken(): Promise<string | null> } | null } };
  const session = browser?.Clerk?.session;
  if (session) {
    let sessionToken: string | null;
    try {
      sessionToken = await session.getToken();
    } catch {
      throw new ApiClientError("Could not retrieve your sign-in session. Please retry.", { code: "SESSION_TOKEN_UNAVAILABLE" });
    }
    if (sessionToken) return sessionToken;
  }
  throw new ApiClientError("Sign in to continue.", { status: 401, code: "SIGN_IN_REQUIRED" });
}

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
  const { timeoutMs = 30000, token: suppliedToken, headers, ...fetchOptions } = options;
  const token = await requestToken(suppliedToken);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const mergedHeaders = new Headers(headers);
  if (token) {
    mergedHeaders.set("Authorization", `Bearer ${token}`);
  } else if (process.env.NODE_ENV !== "production" && !isClerkConfigured()) {
    mergedHeaders.set("x-dev-user-id", "dev-user-1");
    mergedHeaders.set("x-dev-role", "admin");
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
      const payloadObj =
        typeof payload === "object" && payload !== null
          ? (payload as Record<string, unknown>)
          : null;
      const errField = payloadObj?.error;
      const errObj =
        typeof errField === "object" && errField !== null
          ? (errField as Record<string, unknown>)
          : null;

      const errorMessage =
        errObj && typeof errObj.message === "string"
          ? errObj.message
          : typeof errField === "string"
            ? errField
            : payloadObj && typeof payloadObj.message === "string"
              ? payloadObj.message
              : `Request failed with status ${response.status}`;

      const errorCode =
        errObj && typeof errObj.code === "string"
          ? errObj.code
          : payloadObj && typeof payloadObj.code === "string"
            ? payloadObj.code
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

export async function uploadFormDataWithProgress<T>(
  endpoint: string,
  formData: FormData,
  options?: {
    token?: string | null;
    timeoutMs?: number;
    onProgress?: (percent: number) => void;
  }
): Promise<T> {
  const { timeoutMs = 120000, onProgress } = options ?? {};
  const token = await requestToken(options?.token);

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE_URL}${endpoint}`);
    xhr.timeout = timeoutMs;

    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    } else if (process.env.NODE_ENV !== "production" && !isClerkConfigured()) {
      xhr.setRequestHeader("x-dev-user-id", "dev-user-1");
      xhr.setRequestHeader("x-dev-role", "admin");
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

      const parsedObj =
        typeof parsed === "object" && parsed !== null
          ? (parsed as Record<string, unknown>)
          : null;
      const errField = parsedObj?.error;
      const errObj =
        typeof errField === "object" && errField !== null
          ? (errField as Record<string, unknown>)
          : null;

      const errorMessage =
        errObj && typeof errObj.message === "string"
          ? errObj.message
          : typeof errField === "string"
            ? errField
            : parsedObj && typeof parsedObj.message === "string"
              ? parsedObj.message
              : `Upload failed with status ${xhr.status}`;

      const errorCode =
        errObj && typeof errObj.code === "string"
          ? errObj.code
          : parsedObj && typeof parsedObj.code === "string"
            ? parsedObj.code
            : undefined;

      reject(
        new ApiClientError(errorMessage, {
          status: xhr.status,
          code: errorCode,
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

