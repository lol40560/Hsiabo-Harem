import { estimateDecodedTextureBytes } from '@hsiabo/content';

export interface TrackedTextureRecord {
  textureKey: string;
  logicalKey: string;
  width: number;
  height: number;
  estimatedGpuBytes: number;
  lastUsedTick: number;
  mapId: string;
  pinned: boolean;
}

export interface TextureCacheMetrics {
  count: number;
  loadedKeys: string[];
  estimatedDecodedBytes: number;
  estimatedDecodedMb: number;
  cacheHits: number;
  cacheMisses: number;
  evictions: number;
  failedLoads: number;
}

export interface TextureDestroyHost {
  exists: (key: string) => boolean;
  remove: (key: string) => void;
}

/**
 * Tracks decoded RGBA GPU texture memory and enforces soft LRU cache budgets
 * across 24 world maps without interrupting active scene rendering.
 */
export class TextureCacheManager {
  private readonly records = new Map<string, TrackedTextureRecord>();
  private tick = 0;
  private cacheHits = 0;
  private cacheMisses = 0;
  private evictions = 0;
  private failedLoads = 0;

  public touch(textureKey: string, mapId?: string): void {
    const rec = this.records.get(textureKey);
    if (!rec) return;
    this.tick += 1;
    rec.lastUsedTick = this.tick;
    if (mapId) rec.mapId = mapId;
    this.cacheHits += 1;
  }

  public recordMiss(): void {
    this.cacheMisses += 1;
  }

  public recordFailure(): void {
    this.failedLoads += 1;
  }

  public registerLoaded(params: {
    textureKey: string;
    logicalKey: string;
    width: number;
    height: number;
    mapId: string;
    pinned?: boolean;
  }): TrackedTextureRecord {
    this.tick += 1;
    const rec: TrackedTextureRecord = {
      textureKey: params.textureKey,
      logicalKey: params.logicalKey,
      width: Math.max(1, params.width),
      height: Math.max(1, params.height),
      estimatedGpuBytes: estimateDecodedTextureBytes(params.width, params.height),
      lastUsedTick: this.tick,
      mapId: params.mapId,
      pinned: Boolean(params.pinned)
    };
    this.records.set(params.textureKey, rec);
    return rec;
  }

  public evictStaleForKey(
    textures: TextureDestroyHost,
    logicalKey: string,
    activeTextureKey: string
  ): number {
    let removed = 0;
    for (const [texKey, rec] of this.records.entries()) {
      if (rec.logicalKey === logicalKey && texKey !== activeTextureKey) {
        if (textures.exists(texKey)) {
          textures.remove(texKey);
        }
        this.records.delete(texKey);
        this.evictions += 1;
        removed += 1;
      }
    }
    return removed;
  }

  public evictUnused(
    textures: TextureDestroyHost,
    activeMapId: string,
    activeKeys: Set<string>,
    opts?: { maxTextures?: number; maxDecodedBytes?: number }
  ): number {
    const maxTextures = opts?.maxTextures ?? 48;
    const maxDecodedBytes = opts?.maxDecodedBytes ?? 33554432;
    let removed = 0;

    const totalDecoded = () =>
      Array.from(this.records.values()).reduce((sum, r) => sum + r.estimatedGpuBytes, 0);

    if (this.records.size <= maxTextures && totalDecoded() <= maxDecodedBytes) {
      return 0;
    }

    const candidates = Array.from(this.records.values())
      .filter((r) => !r.pinned && !activeKeys.has(r.textureKey))
      .sort((a, b) => {
        const aCurrent = a.mapId === activeMapId ? 1 : 0;
        const bCurrent = b.mapId === activeMapId ? 1 : 0;
        if (aCurrent !== bCurrent) return aCurrent - bCurrent;
        return a.lastUsedTick - b.lastUsedTick;
      });

    for (const rec of candidates) {
      if (this.records.size <= maxTextures && totalDecoded() <= maxDecodedBytes) {
        break;
      }
      if (textures.exists(rec.textureKey)) {
        textures.remove(rec.textureKey);
      }
      this.records.delete(rec.textureKey);
      this.evictions += 1;
      removed += 1;
    }
    return removed;
  }

  public getMetrics(): TextureCacheMetrics {
    const list = Array.from(this.records.values());
    const estimatedDecodedBytes = list.reduce((sum, r) => sum + r.estimatedGpuBytes, 0);
    return {
      count: list.length,
      loadedKeys: list.map((r) => r.textureKey).slice(0, 40),
      estimatedDecodedBytes,
      estimatedDecodedMb: Math.round((estimatedDecodedBytes / (1024 * 1024)) * 1000) / 1000,
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      evictions: this.evictions,
      failedLoads: this.failedLoads
    };
  }
}
