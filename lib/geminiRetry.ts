const RETRY_BACKOFF_MS = [800, 1600] as const;

/** Extract an HTTP status code from a Gemini SDK ApiError or nested JSON message. */
export function getGeminiErrorStatus(err: unknown, fallback = 500): number {
  if (err && typeof err === "object") {
    const record = err as { status?: unknown; code?: unknown };
    for (const candidate of [record.status, record.code]) {
      if (typeof candidate === "number" && candidate >= 400 && candidate <= 599) {
        return candidate;
      }
    }
  }

  if (err instanceof Error) {
    const msg = err.message;
    try {
      const parsed = JSON.parse(msg) as { error?: { code?: unknown; status?: unknown } };
      const nestedCode = parsed?.error?.code;
      if (typeof nestedCode === "number" && nestedCode >= 400 && nestedCode <= 599) {
        return nestedCode;
      }
      if (parsed?.error?.status === "UNAVAILABLE") return 503;
      if (parsed?.error?.status === "RESOURCE_EXHAUSTED") return 429;
    } catch {
      // Message is plain text, inspect known transient patterns below.
    }

    if (/\b503\b|UNAVAILABLE|high demand|overloaded/i.test(msg)) {
      return 503;
    }
    if (/\b429\b|RESOURCE_EXHAUSTED|too many requests|rate limit/i.test(msg)) {
      return 429;
    }
  }

  return fallback;
}

function isRetryableGeminiError(err: unknown): boolean {
  const status = getGeminiErrorStatus(err, 0);
  return status === 503 || status === 429;
}

/**
 * Retry a Gemini API call up to 3 total attempts (800ms then 1600ms backoff)
 * only when Gemini returns a transient 503 (UNAVAILABLE) or 429 error.
 */
export async function withGeminiRetry<T>(operation: () => Promise<T>): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= RETRY_BACKOFF_MS.length; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      const delayMs = RETRY_BACKOFF_MS[attempt];
      if (delayMs === undefined || !isRetryableGeminiError(err)) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw lastError;
}
