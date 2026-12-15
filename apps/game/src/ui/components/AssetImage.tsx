import type { CSSProperties } from 'react';
import { useGameStore } from '../../store/useGameStore';

interface AssetImageProps {
  logicalKey: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Renders any game image exclusively through AssetResolver by logical key.
 * Automatically updates when asset overrides or greybox preferences change.
 */
export function AssetImage({ logicalKey, alt, className, style }: AssetImageProps) {
  // Subscribe to assetTick & preferGreybox so live swaps re-render automatically
  useGameStore((s) => s.assetTick);
  useGameStore((s) => s.accountMeta.settings.preferGreybox);
  const resolveAsset = useGameStore((s) => s.resolveAsset);
  const resolved = resolveAsset(logicalKey);

  return (
    <img
      src={resolved.url}
      alt={alt}
      className={className}
      style={style}
      data-logical-key={logicalKey}
      data-asset-approved={resolved.isApproved ? 'true' : 'false'}
      data-asset-fallback={resolved.isFallback ? 'true' : 'false'}
      draggable={false}
    />
  );
}
