import * as React from 'react';
import { cn } from '@/lib/utils';

export type LiquidGlassType = 'rounded' | 'pill' | 'circle';

export interface LiquidGlassProps extends React.HTMLAttributes<HTMLDivElement> {
  type?: LiquidGlassType;
  borderRadius?: number;
  tintOpacity?: number;
  refract?: boolean;
}

/**
 * React wrapper mirroring dashersw/liquid-glass-js's Container API
 * (rounded / pill / circle, borderRadius, tintOpacity) using live GPU-accelerated
 * CSS + SVG refraction instead of slow html2canvas snapshots.
 */
export const LiquidGlass = React.forwardRef<HTMLDivElement, LiquidGlassProps>(
  (
    {
      type = 'rounded',
      borderRadius,
      tintOpacity,
      refract = false,
      className,
      style,
      children,
      ...props
    },
    ref
  ) => {
    const resolvedStyle: React.CSSProperties = {
      ...(borderRadius !== undefined && type === 'rounded'
        ? { borderRadius: `${borderRadius}px` }
        : {}),
      ...(tintOpacity !== undefined
        ? ({ '--lg-tint-opacity': String(tintOpacity) } as React.CSSProperties)
        : {}),
      ...style,
    };

    return (
      <div
        ref={ref}
        className={cn(
          refract ? 'apple-glass-overlay' : 'apple-glass',
          type === 'rounded' && 'rounded-[8px]',
          type === 'pill' && 'rounded-full',
          type === 'circle' && 'aspect-square rounded-full flex items-center justify-center',
          className
        )}
        style={resolvedStyle}
        {...props}
      >
        {children}
      </div>
    );
  }
);
LiquidGlass.displayName = 'LiquidGlass';
