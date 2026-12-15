import React from 'react';
import { ASSET_REGISTRY } from '@hsiabo/content';
import { useGameStore } from '../../store/useGameStore';

/**
 * Resolves an approved production brand/UI artwork path or test override without
 * triggering unapproved missing-asset diagnostics on unpopulated Muse slots.
 */
export function useBrandSlotSrc(logicalId: string): string | null {
  const assetOverrides = useGameStore((s) => s.assetOverrides);
  const entry = ASSET_REGISTRY.entries[logicalId];
  return assetOverrides[logicalId] ?? entry?.approvedPath ?? null;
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
 * Preserves full code-rendered typography/controls whenever approved artwork is deferred.
 */
export const BrandSlot: React.FC<BrandSlotProps> = ({
  logicalId,
  alt,
  className,
  style,
  fallback = null
}) => {
  const src = useBrandSlotSrc(logicalId);
  if (!src) {
    return <>{fallback}</>;
  }
  return <img src={src} alt={alt} className={className} style={style} data-brand-slot={logicalId} />;
};
