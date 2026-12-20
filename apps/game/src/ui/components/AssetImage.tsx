import { useEffect, useState, type CSSProperties } from 'react';
import { buildMissingPlaceholderSvgDataUri } from '@hsiabo/content';
import { gameAssetResolver, useGameStore } from '../../store/useGameStore';
import { useViewportProfile } from '../hooks/useViewportProfile';

interface AssetImageProps {
  logicalKey: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Renders any game image exclusively through AssetResolver by logical key.
 * Automatically selects desktop/mobile derivative tier and falls back cleanly
 * through approved neutral portraits before placeholder fallback (B10).
 */
export function AssetImage({ logicalKey, alt, className, style }: AssetImageProps) {
  useGameStore((s) => s.assetTick);
  const preferGreybox = useGameStore((s) => s.accountMeta.settings.preferGreybox);
  const resolveAsset = useGameStore((s) => s.resolveAsset);
  const viewport = useViewportProfile();
  const viewportTier = viewport.isMobile ? 'mobile' : 'desktop';

  let resolved = resolveAsset(logicalKey, viewportTier);
  // If a specific portrait expression lacks an approved image, step gracefully to approved neutral.png
  const portraitMatch = logicalKey.match(/^characters\/([^/]+)\/vn\/([^/]+)\.png$/);
  if (!preferGreybox && !resolved.isApproved && portraitMatch && portraitMatch[2] !== 'neutral') {
    const neutralFallback = resolveAsset(`characters/${portraitMatch[1]}/vn/neutral.png`, viewportTier);
    if (neutralFallback.isApproved) {
      resolved = neutralFallback;
    }
  }

  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    setFailedUrl(null);
  }, [resolved.url, logicalKey]);

  const useFallback = failedUrl === resolved.url;
  const fallbackAsset = useFallback
    ? gameAssetResolver.resolve(logicalKey, { preferGreybox: true, viewportTier })
    : null;
  const finalSrc = useFallback
    ? fallbackAsset && fallbackAsset.url !== resolved.url
      ? fallbackAsset.url
      : buildMissingPlaceholderSvgDataUri(logicalKey, resolved.width, resolved.height)
    : resolved.url;

  return (
    <img
      src={finalSrc}
      alt={alt}
      className={className}
      style={style}
      decoding="async"
      data-logical-key={logicalKey}
      data-asset-approved={useFallback ? 'false' : resolved.isApproved ? 'true' : 'false'}
      data-asset-fallback={useFallback || resolved.isFallback ? 'true' : 'false'}
      data-asset-tier={useFallback ? 'placeholder' : resolved.variantTier ?? 'placeholder'}
      draggable={false}
      onError={() => {
        if (failedUrl !== resolved.url) {
          gameAssetResolver.recordMissingDiagnostic(logicalKey);
          setFailedUrl(resolved.url);
        }
      }}
    />
  );
}
