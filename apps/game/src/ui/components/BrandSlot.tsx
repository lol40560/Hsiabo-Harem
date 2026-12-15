import React, { useEffect, useState } from 'react';
import { type ResolvedUiSlotAsset } from '@hsiabo/content';
import { gameAssetResolver, useGameStore } from '../../store/useGameStore';
import { useViewportProfile } from '../hooks/useViewportProfile';

/**
 * Resolves an approved production brand/UI artwork path or test override without
 * triggering unapproved missing-asset diagnostics on unpopulated Muse slots.
 */
export function useBrandSlotAsset(logicalId: string): ResolvedUiSlotAsset | null {
  useGameStore((s) => s.assetTick);
  const preferGreybox = useGameStore((s) => s.accountMeta.settings.preferGreybox);
  const assetOverrides = useGameStore((s) => s.assetOverrides);
  const viewport = useViewportProfile();
  const viewportTier = viewport.isMobile ? 'mobile' : 'desktop';

  return gameAssetResolver.resolveUiSlot(logicalId, {
    preferGreybox,
    overrides: assetOverrides,
    viewportTier
  });
}

export function useBrandSlotSrc(logicalId: string): string | null {
  return useBrandSlotAsset(logicalId)?.url ?? null;
}

export interface BrandSlotProps {
  logicalId: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  fallback?: React.ReactNode;
}

/**
 * Prepared integration slot for approved Muse Production Branding & UI assets.
 * Preserves full code-rendered typography/controls whenever approved artwork is deferred or fails to decode.
 */
export const BrandSlot: React.FC<BrandSlotProps> = ({
  logicalId,
  alt,
  className,
  style,
  fallback = null
}) => {
  const asset = useBrandSlotAsset(logicalId);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    setFailedUrl(null);
  }, [asset?.url]);

  if (!asset || failedUrl === asset.url) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={asset.url}
      alt={alt}
      className={className}
      style={style}
      decoding="async"
      data-brand-slot={logicalId}
      data-brand-tier={asset.variantTier}
      onError={() => setFailedUrl(asset.url)}
    />
  );
};

export interface BrandSpriteStripSlotProps {
  logicalId: string;
  frameCount?: number;
  sizePx?: number;
  className?: string;
  fallback?: React.ReactNode;
}

/**
 * Renders a horizontal sprite-strip UI slot (e.g. 512x128 4-frame loading spinner)
 * stepping one frame at a time without squashing the full strip into a square.
 */
export const BrandSpriteStripSlot: React.FC<BrandSpriteStripSlotProps> = ({
  logicalId,
  frameCount = 4,
  sizePx = 32,
  className,
  fallback = null
}) => {
  const asset = useBrandSlotAsset(logicalId);
  if (!asset) {
    return <>{fallback}</>;
  }
  const frames = asset.frameCount ?? frameCount;
  return (
    <span
      role="img"
      aria-label="載入中"
      data-brand-slot={logicalId}
      className={`brand-spinner-strip ${className ?? ''}`}
      style={
        {
          width: sizePx,
          height: sizePx,
          backgroundImage: `url(${asset.url})`,
          backgroundSize: `${frames * 100}% 100%`,
          '--strip-frames': String(frames)
        } as React.CSSProperties
      }
    />
  );
};
