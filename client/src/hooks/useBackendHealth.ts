import { useCallback, useEffect, useState } from 'react';
import { fetchBackendHealth } from '../lib/api';
import type { HealthState } from '../types/capsule';

export function useBackendHealth() {
  const [health, setHealth] = useState<HealthState>({ status: 'loading' });

  const checkHealth = useCallback(async (signal?: AbortSignal): Promise<HealthState> => {
    setHealth({ status: 'loading' });
    try {
      const data = await fetchBackendHealth(signal);
      if (signal?.aborted) {
        return { status: 'loading' };
      }
      const next: HealthState = { status: 'healthy', data, checkedAt: new Date() };
      setHealth(next);
      return next;
    } catch (err) {
      if (signal?.aborted) {
        return { status: 'loading' };
      }
      const message = err instanceof Error ? err.message : 'Unable to reach the API server.';
      const next: HealthState = { status: 'error', message, checkedAt: new Date() };
      setHealth(next);
      return next;
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  return { health, checkHealth };
}
