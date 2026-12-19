import { cn } from '@/lib/utils';

interface AppLogoProps {
  className?: string;
  size?: number;
}

/**
 * Pure inline SVG brand logo (zero image fetch, instant render).
 * Curly braces frame an orange 3-node stepping roadmap ending in a teal diamond.
 */
export function AppLogo({ className, size = 28 }: AppLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {/* Left curly brace */}
      <path
        d="M32 17H27C22 17 20 20 20 25V47C20 53 17 57 10 60C17 63 20 67 20 73V95C20 100 22 103 27 103H32"
        className="stroke-[#0b1426] dark:stroke-[#f4f4f2]"
        strokeWidth="5.2"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />
      {/* Right curly brace */}
      <path
        d="M88 17H93C98 17 100 20 100 25V47C100 53 103 57 110 60C103 63 100 67 100 73V95C100 100 98 103 93 103H88"
        className="stroke-[#0b1426] dark:stroke-[#f4f4f2]"
        strokeWidth="5.2"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />

      {/* Accent stepping path connectors */}
      <path
        d="M39 81V72L45 66H52"
        stroke="var(--accent)"
        strokeWidth="4.8"
        strokeLinecap="butt"
        strokeLinejoin="miter"
      />
      <path
        d="M59 59V50L65 44H72"
        stroke="var(--accent)"
        strokeWidth="4.8"
        strokeLinecap="butt"
        strokeLinejoin="miter"
      />
      <path
        d="M79 37V30"
        stroke="var(--accent)"
        strokeWidth="4.8"
        strokeLinecap="butt"
      />

      {/* Accent hollow roadmap nodes */}
      <circle cx="39" cy="88" r="7" stroke="var(--accent)" strokeWidth="4.8" />
      <circle cx="59" cy="66" r="7" stroke="var(--accent)" strokeWidth="4.8" />
      <circle cx="79" cy="44" r="7" stroke="var(--accent)" strokeWidth="4.8" />

      {/* Teal hollow goal diamond */}
      <polygon
        points="79,11 89,21 79,31 69,21"
        stroke="#00b8a3"
        strokeWidth="4.8"
        strokeLinejoin="miter"
      />
    </svg>
  );
}
