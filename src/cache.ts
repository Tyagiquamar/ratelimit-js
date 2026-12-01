import type { EphemeralCache } from "./types";

const sharedMetadata = new WeakMap<Map<string, number>, Map<symbol, unknown>>();

export class Cache implements EphemeralCache {
  /**
   * Stores identifier -> reset (in milliseconds)
   */
  private readonly cache: Map<string, number>;

  constructor(cache: Map<string, number>) {
    this.cache = cache;
    if (!sharedMetadata.has(cache)) {
      sharedMetadata.set(cache, new Map());
    }
  }

  public getMetadata<T>(key: symbol, create: () => T): T {
    const metadata = sharedMetadata.get(this.cache)!;
    if (!metadata.has(key)) {
      metadata.set(key, create());
    }
    return metadata.get(key) as T;
  }

  public isBlocked(identifier: string): { blocked: boolean; reset: number } {
    if (!this.cache.has(identifier)) {
      return { blocked: false, reset: 0 };
    }
    const reset = this.cache.get(identifier)!;
    if (reset < Date.now()) {
      this.cache.delete(identifier);
      return { blocked: false, reset: 0 };
    }

    return { blocked: true, reset: reset };
  }

  public blockUntil(identifier: string, reset: number): void {
    this.cache.set(identifier, reset);
  }

  public set(key: string, value: number): void {
    this.cache.set(key, value);
  }
  public get(key: string): number | null {
    return this.cache.get(key) ?? null;
  }

  public incr(key: string, incrementAmount: number = 1): number {
    let value = this.cache.get(key) ?? 0;
    value += incrementAmount;
    this.cache.set(key, value);
    return value;
  }

  public pop(key: string): void {
    this.cache.delete(key);
  }

  public empty(): void {
    this.cache.clear();
  }

  public size(): number {
    return this.cache.size;
  }
}
