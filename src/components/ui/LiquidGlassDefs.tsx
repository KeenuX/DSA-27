'use client';

/**
 * Intentionally no-op: SVG feTurbulence backdrop-filter pipelines drop Chromium
 * from 144Hz down to ~20fps on scroll. Liquid glass surfaces now use pure
 * GPU-composited gradients, specular rims, and lightweight blur strictly on overlays.
 */
export function LiquidGlassDefs() {
  return null;
}
