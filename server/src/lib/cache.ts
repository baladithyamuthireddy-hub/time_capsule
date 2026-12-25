export interface CacheEntry<T> {
  value: T;
  createdAt: number;
  expiresAt: number;
}

export type CacheLookup<T> =
  | { hit: 'fresh'; value: T; createdAt: number }
  | { hit: 'stale'; value: T; createdAt: number }
  | { hit: 'miss' };

/**
 * Bounded in-memory TTL cache with LRU-style eviction and optional stale lookup
 * so upstream API hiccups can return previously verified responses when marked stale.
 */
export class TtlCache<T = unknown> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly maxEntries: number;
  private readonly maxStaleMs: number;

  constructor(options?: { maxEntries?: number; maxStaleMs?: number }) {
    this.maxEntries = options?.maxEntries ?? 500;
    this.maxStaleMs = options?.maxStaleMs ?? 7 * 86_400_000;
  }

  get(key: string, now = Date.now()): CacheLookup<T> {
    const entry = this.store.get(key);
    if (!entry) {
      return { hit: 'miss' };
    }

    // Refresh insertion order for basic LRU behavior
    this.store.delete(key);
    this.store.set(key, entry);

    if (now <= entry.expiresAt) {
      return { hit: 'fresh', value: entry.value, createdAt: entry.createdAt };
    }

    if (now <= entry.expiresAt + this.maxStaleMs) {
      return { hit: 'stale', value: entry.value, createdAt: entry.createdAt };
    }

    this.store.delete(key);
    return { hit: 'miss' };
  }

  set(key: string, value: T, ttlMs: number, now = Date.now()): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      createdAt: now,
      expiresAt: now + Math.max(0, ttlMs),
    });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}

export const sharedApiCache = new TtlCache<unknown>({
  maxEntries: 600,
  maxStaleMs: 7 * 86_400_000,
});
