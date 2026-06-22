type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

type CacheStats = {
  hits: number;
  misses: number;
  sets: number;
  invalidations: number;
  size: number;
  keys: string[];
};

class MemoryCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private hits = 0;
  private misses = 0;
  private sets = 0;
  private invalidations = 0;

  set<T>(key: string, value: T, ttlMs: number): void {
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
    this.sets++;
  }

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses++;
      return undefined;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses++;
      return undefined;
    }
    this.hits++;
    return entry.value as T;
  }

  async getOrSet<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
    const cached = this.get<T>(key);
    if (cached !== undefined) return cached;
    const value = await fn();
    this.set(key, value, ttlMs);
    return value;
  }

  delete(key: string): void {
    if (this.store.delete(key)) this.invalidations++;
  }

  deleteByPrefix(prefix: string): number {
    let count = 0;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
        this.invalidations++;
        count++;
      }
    }
    return count;
  }

  clear(): number {
    const count = this.store.size;
    this.store.clear();
    this.invalidations += count;
    return count;
  }

  stats(): CacheStats {
    this.evictExpired();
    return {
      hits: this.hits,
      misses: this.misses,
      sets: this.sets,
      invalidations: this.invalidations,
      size: this.store.size,
      keys: Array.from(this.store.keys()),
    };
  }

  resetStats(): void {
    this.hits = 0;
    this.misses = 0;
    this.sets = 0;
    this.invalidations = 0;
  }

  private evictExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) this.store.delete(key);
    }
  }
}

export const cache = new MemoryCache();

// TTL constants (ms)
export const TTL = {
  WIKI: 5 * 60 * 1000,        // 5 min
  LEGAL: 10 * 60 * 1000,      // 10 min
  I18N: 10 * 60 * 1000,       // 10 min
  VOTE_HISTORY: 3 * 60 * 1000, // 3 min
  VOTE_LEADERBOARD: 5 * 60 * 1000, // 5 min
  DISCORD_STATS: 2 * 60 * 1000, // 2 min
  MINECRAFT_STATUS: 60 * 1000,  // 1 min
};

// Cache key prefixes
export const KEYS = {
  WIKI_LIST: "wiki:list",
  WIKI_ARTICLE: (slug: string) => `wiki:article:${slug}`,
  LEGAL_LIST: "legal:list",
  LEGAL_PAGE: (slug: string) => `legal:page:${slug}`,
  I18N_STATUS: "i18n:status",
  I18N_LANG: (lang: string) => `i18n:lang:${lang}`,
  VOTE_HISTORY: "vote:history",
  VOTE_LEADERBOARD: "vote:leaderboard",
  DISCORD_STATS: "discord:stats",
  MINECRAFT_STATUS: "minecraft:status",
};
