import type { HealthResponse } from '../types/capsule';

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
const API_BASE_URL = rawBaseUrl ? rawBaseUrl.replace(/\/+$/, '') : '';
const REQUEST_TIMEOUT_MS = 6000;

interface ApiErrorPayload {
  error?: {
    message?: string;
  };
}

function isHealthResponse(value: unknown): value is HealthResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    record.status === 'ok' &&
    typeof record.service === 'string' &&
    typeof record.version === 'string' &&
    typeof record.stage === 'number' &&
    typeof record.timestamp === 'string' &&
    typeof record.uptimeSeconds === 'number'
  );
}

export async function fetchBackendHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  try {
    const response = await fetch(`${API_BASE_URL}/api/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      let message = `API responded with status ${response.status}.`;
      try {
        const payload = (await response.json()) as ApiErrorPayload;
        if (payload.error?.message) {
          message = payload.error.message;
        }
      } catch {
        // Keep HTTP status message when response body is not JSON
      }
      throw new Error(message);
    }

    const data: unknown = await response.json();
    if (!isHealthResponse(data)) {
      throw new Error('API health response format did not match expected schema.');
    }

    return data;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('API health check timed out. Confirm the server is running on port 4000.');
    }
    if (err instanceof TypeError) {
      throw new Error('Unable to reach the API server. Start the backend to enable live checks.');
    }
    throw err instanceof Error ? err : new Error('Unable to verify API status.');
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', forwardAbort);
  }
}
