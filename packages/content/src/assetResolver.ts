import type {
  AssetPackManifest,
  AssetRegistryData,
  AssetRegistryEntry,
  ResolvedAsset,
  ResolvedUiSlotAsset,
  ViewportTier
} from './types';

function inferMimeType(filePath: string): string {
  const lower = filePath.toLowerCase().split('?')[0];
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.startsWith('data:image/svg+xml')) return 'image/svg+xml';
  if (lower.startsWith('data:image/webp')) return 'image/webp';
  if (lower.startsWith('data:image/png')) return 'image/png';
  return 'application/octet-stream';
}

export function estimateDecodedTextureBytes(width: number, height: number): number {
  return Math.max(1, Math.round(width)) * Math.max(1, Math.round(height)) * 4;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildMissingPlaceholderSvgDataUri(logicalKey: string, width = 320, height = 240): string {
  const safeKey = escapeXml(logicalKey);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" rx="12" fill="#292638" stroke="#E5A9BD" stroke-width="3" stroke-dasharray="6 4"/>
  <text x="${width / 2}" y="${height / 2 - 12}" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="bold" fill="#FFF7EC">MISSING ASSET KEY</text>
  <text x="${width / 2}" y="${height / 2 + 16}" text-anchor="middle" font-family="monospace" font-size="11" fill="#9DBCD8">${safeKey}</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export interface ResolveAssetOptions {
  preferGreybox?: boolean;
  overrides?: Record<string, string>;
  basePrefix?: string;
  viewportTier?: ViewportTier;
}

export class AssetResolver {
  private readonly registry: AssetRegistryData;
  private readonly overrides = new Map<string, string>();
  private readonly missingDiagnostics = new Set<string>();
  private productionPack: AssetPackManifest | null = null;
  private basePrefix: string;

  constructor(registry: AssetRegistryData, basePrefix = './', productionPack: AssetPackManifest | null = null) {
    this.registry = registry;
    this.basePrefix = basePrefix;
    this.productionPack = productionPack;
  }

  public setBasePrefix(prefix: string): void {
    this.basePrefix = prefix;
  }

  public applyProductionPack(pack: AssetPackManifest | null): void {
    this.productionPack = pack;
  }

  public getProductionPack(): AssetPackManifest | null {
    return this.productionPack;
  }

  public registerOverride(logicalKey: string, url: string): void {
    this.overrides.set(logicalKey, url);
  }

  public clearOverride(logicalKey: string): void {
    this.overrides.delete(logicalKey);
  }

  public clearAllOverrides(): void {
    this.overrides.clear();
  }

  public getOverrides(): Record<string, string> {
    return Object.fromEntries(this.overrides.entries());
  }

  public getEntry(logicalKey: string): AssetRegistryEntry | undefined {
    return this.registry.entries[logicalKey];
  }

  public getAllKeys(): string[] {
    return Object.keys(this.registry.entries);
  }

  public getKeysByPack(packName: string): string[] {
    return Object.entries(this.registry.entries)
      .filter(([, entry]) => entry.pack === packName)
      .map(([key]) => key);
  }

  public getMissingDiagnostics(): string[] {
    return Array.from(this.missingDiagnostics.values());
  }

  public recordMissingDiagnostic(logicalKey: string): void {
    this.missingDiagnostics.add(logicalKey);
  }

  public clearDiagnostics(): void {
    this.missingDiagnostics.clear();
  }

  private normalizePath(p: string, basePrefix: string): string {
    if (
      p.startsWith('data:') ||
      p.startsWith('blob:') ||
      p.startsWith('http://') ||
      p.startsWith('https://') ||
      p.startsWith('./') ||
      p.startsWith('/')
    ) {
      return p;
    }
    return `${basePrefix.replace(/\/?$/, '/')}${p.replace(/^\.\//, '')}`;
  }

  public resolve(logicalKey: string, opts?: ResolveAssetOptions): ResolvedAsset {
    const base = opts?.basePrefix ?? this.basePrefix;
    const tier: ViewportTier = opts?.viewportTier ?? 'desktop';
    const overrideUrl = opts?.overrides?.[logicalKey] ?? this.overrides.get(logicalKey);
    const entry = this.registry.entries[logicalKey];

    if (!entry) {
      if (overrideUrl) {
        const normalized = this.normalizePath(overrideUrl, base);
        return {
          logicalKey,
          url: normalized,
          mimeType: inferMimeType(normalized),
          width: 320,
          height: 240,
          anchor: [0.5, 0.5],
          kind: 'unknown',
          pack: 'override',
          label: logicalKey,
          isFallback: false,
          isApproved: true,
          decodedBytes: estimateDecodedTextureBytes(320, 240),
          variantTier: 'override'
        };
      }
      this.missingDiagnostics.add(logicalKey);
      return {
        logicalKey,
        url: buildMissingPlaceholderSvgDataUri(logicalKey),
        mimeType: 'image/svg+xml',
        width: 320,
        height: 240,
        anchor: [0.5, 0.5],
        kind: 'missing',
        pack: 'fallback',
        label: `Missing: ${logicalKey}`,
        isFallback: true,
        isApproved: false,
        decodedBytes: estimateDecodedTextureBytes(320, 240),
        variantTier: 'placeholder'
      };
    }

    if (overrideUrl) {
      const normalized = this.normalizePath(overrideUrl, base);
      return {
        logicalKey,
        url: normalized,
        mimeType: inferMimeType(normalized),
        width: entry.width,
        height: entry.height,
        anchor: entry.anchor,
        kind: entry.kind,
        pack: entry.pack,
        label: entry.label,
        isFallback: false,
        isApproved: true,
        decodedBytes: estimateDecodedTextureBytes(entry.width, entry.height),
        variantTier: 'override'
      };
    }

    const packEntry = !opts?.preferGreybox ? this.productionPack?.entries?.[logicalKey] : undefined;
    if (packEntry && packEntry.status === 'approved') {
      const variant = tier === 'mobile' && packEntry.mobile ? packEntry.mobile : packEntry.desktop;
      const url = this.normalizePath(variant.path, base);
      return {
        logicalKey,
        url,
        mimeType: inferMimeType(url),
        width: variant.width,
        height: variant.height,
        anchor: packEntry.anchor ?? entry.anchor,
        kind: entry.kind,
        pack: entry.pack,
        label: entry.label,
        isFallback: false,
        isApproved: true,
        decodedBytes: variant.decodedBytes || estimateDecodedTextureBytes(variant.width, variant.height),
        variantTier: tier === 'mobile' && packEntry.mobile ? 'mobile' : 'desktop',
        loadingGroup: packEntry.loadingGroup,
        sourceSha256: packEntry.sourceSha256,
        derivativeSha256: variant.sha256
      };
    }

    const useApproved = !opts?.preferGreybox && Boolean(entry.approvedPath);
    const chosenRaw = useApproved && entry.approvedPath ? entry.approvedPath : entry.placeholderPath;
    const url = this.normalizePath(chosenRaw, base);

    return {
      logicalKey,
      url,
      mimeType: inferMimeType(url),
      width: entry.width,
      height: entry.height,
      anchor: entry.anchor,
      kind: entry.kind,
      pack: entry.pack,
      label: entry.label,
      isFallback: false,
      isApproved: useApproved,
      decodedBytes: estimateDecodedTextureBytes(entry.width, entry.height),
      variantTier: useApproved ? 'desktop' : 'placeholder'
    };
  }

  public resolveUiSlot(logicalId: string, opts?: ResolveAssetOptions): ResolvedUiSlotAsset | null {
    const base = opts?.basePrefix ?? this.basePrefix;
    const tier: ViewportTier = opts?.viewportTier ?? 'desktop';
    const overrideUrl = opts?.overrides?.[logicalId] ?? this.overrides.get(logicalId);
    const registryEntry = this.registry.entries[logicalId];

    if (overrideUrl) {
      const url = this.normalizePath(overrideUrl, base);
      const w = registryEntry?.width ?? 256;
      const h = registryEntry?.height ?? 256;
      return {
        logicalId,
        url,
        mimeType: inferMimeType(url),
        width: w,
        height: h,
        decodedBytes: estimateDecodedTextureBytes(w, h),
        isApproved: true,
        variantTier: 'override'
      };
    }

    if (opts?.preferGreybox) {
      return null;
    }

    const packSlot = this.productionPack?.uiSlots?.[logicalId];
    if (packSlot && packSlot.status === 'approved') {
      const variant = tier === 'mobile' && packSlot.mobile ? packSlot.mobile : packSlot.desktop;
      const url = this.normalizePath(variant.path, base);
      return {
        logicalId,
        url,
        mimeType: inferMimeType(url),
        width: variant.width,
        height: variant.height,
        decodedBytes: variant.decodedBytes || estimateDecodedTextureBytes(variant.width, variant.height),
        isApproved: true,
        variantTier: tier === 'mobile' && packSlot.mobile ? 'mobile' : 'desktop',
        frameCount: packSlot.frameCount,
        frameWidth: packSlot.frameWidth,
        frameHeight: packSlot.frameHeight
      };
    }

    if (registryEntry?.approvedPath) {
      const url = this.normalizePath(registryEntry.approvedPath, base);
      return {
        logicalId,
        url,
        mimeType: inferMimeType(url),
        width: registryEntry.width,
        height: registryEntry.height,
        decodedBytes: estimateDecodedTextureBytes(registryEntry.width, registryEntry.height),
        isApproved: true,
        variantTier: 'desktop'
      };
    }

    return null;
  }
}
