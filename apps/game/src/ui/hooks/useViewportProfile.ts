import { useEffect, useState } from 'react';

export interface ViewportProfile {
  width: number;
  height: number;
  isMobilePortrait: boolean;
  isMobileLandscape: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
}

function computeProfile(): ViewportProfile {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      isMobilePortrait: false,
      isMobileLandscape: false,
      isMobile: false,
      isTablet: false,
      isDesktop: true
    };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const isMobilePortrait = width <= 767 && height >= width;
  const isMobileLandscape = height <= 500 && width > height;
  const isMobile = isMobilePortrait || isMobileLandscape;
  const isTablet = !isMobile && width < 1024;
  const isDesktop = !isMobile;

  return {
    width,
    height,
    isMobilePortrait,
    isMobileLandscape,
    isMobile,
    isTablet,
    isDesktop
  };
}

export function useViewportProfile(): ViewportProfile {
  const [profile, setProfile] = useState<ViewportProfile>(computeProfile);

  useEffect(() => {
    const update = () => {
      setProfile((prev) => {
        const next = computeProfile();
        if (
          prev.width === next.width &&
          prev.height === next.height &&
          prev.isMobilePortrait === next.isMobilePortrait &&
          prev.isMobileLandscape === next.isMobileLandscape
        ) {
          return prev;
        }
        return next;
      });
    };
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return profile;
}
