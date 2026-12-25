import { env } from '../config/env.js';

export type UpstreamErrorKind = 'timeout' | 'rate_limited' | 'http_error' | 'network' | 'invalid_json';

export class UpstreamHttpError extends Error {
  public readonly kind: UpstreamErrorKind;
  public readonly statusCode: number | null;
  public readonly serviceName: string;

  constructor(
    serviceName: string,
    kind: UpstreamErrorKind,
    message: string,
    statusCode: number | null = null,
  ) {
    super(message);
    this.name = 'UpstreamHttpError';
    this.serviceName = serviceName;
    this.kind = kind;
    this.statusCode = statusCode;
  }
}

export interface FetchJsonOptions {
  serviceName: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
  fetchImpl?: typeof fetch;
}

const RETRYABLE_STATUSES = new Set([500, 502, 503, 504]);

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchJson<T>(url: string, options: FetchJsonOptions): Promise<T> {
  const {
    serviceName,
    headers = {},
    timeoutMs = env.externalApiTimeoutMs,
    retries = 1,
    retryDelayMs = 350,
    fetchImpl = fetch,
  } = options;

  let lastError: UpstreamHttpError | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchImpl(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          ...headers,
        },
        signal: controller.signal,
      });

      if (response.status === 429) {
        throw new UpstreamHttpError(
          serviceName,
          'rate_limited',
          `${serviceName} rate limit reached. Try again shortly.`,
          429,
        );
      }

      if (!response.ok) {
        const err = new UpstreamHttpError(
          serviceName,
          'http_error',
          `${serviceName} responded with HTTP ${response.status}.`,
          response.status,
        );
        if (RETRYABLE_STATUSES.has(response.status) && attempt < retries) {
          lastError = err;
          await delay(retryDelayMs * (attempt + 1));
          continue;
        }
        throw err;
      }

      try {
        return (await response.json()) as T;
      } catch (parseErr) {
        if (controller.signal.aborted || (parseErr instanceof DOMException && parseErr.name === 'AbortError')) {
          throw parseErr;
        }
        throw new UpstreamHttpError(
          serviceName,
          'invalid_json',
          `${serviceName} returned an unreadable JSON payload.`,
          response.status,
        );
      }
    } catch (err) {
      if (err instanceof UpstreamHttpError) {
        if (
          (err.kind === 'http_error' && err.statusCode !== null && RETRYABLE_STATUSES.has(err.statusCode)) &&
          attempt < retries
        ) {
          lastError = err;
          await delay(retryDelayMs * (attempt + 1));
          continue;
        }
        throw err;
      }

      if (err instanceof DOMException && err.name === 'AbortError') {
        const timeoutErr = new UpstreamHttpError(
          serviceName,
          'timeout',
          `${serviceName} request timed out after ${timeoutMs}ms.`,
          null,
        );
        if (attempt < retries) {
          lastError = timeoutErr;
          await delay(retryDelayMs * (attempt + 1));
          continue;
        }
        throw timeoutErr;
      }

      const netErr = new UpstreamHttpError(
        serviceName,
        'network',
        `Unable to reach ${serviceName}.`,
        null,
      );
      if (attempt < retries) {
        lastError = netErr;
        await delay(retryDelayMs * (attempt + 1));
        continue;
      }
      throw netErr;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError ?? new UpstreamHttpError(serviceName, 'network', `Unable to reach ${serviceName}.`);
}
