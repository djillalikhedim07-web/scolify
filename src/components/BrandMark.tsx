import React from 'react';

interface BrandMarkProps {
  className?: string;
  variant?: 'icon' | 'lockup' | 'stacked';
  theme?: 'light' | 'dark' | 'print';
}

/**
 * Exact transparent vector recreation of the Scolify logo:
 * - Interwoven Deep Navy (#1E3A8A) & Vibrant Teal (#0D9488) ribbons
 * - Minimal graduation cap with subtle gradient & tassel
 * - Warm Amber (#F59E0B) 4-point star accent
 * - Wordmark "Scolify" with amber star dot over the "i"
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  className = 'w-9 h-9',
  variant = 'icon',
  theme = 'light',
}) => {
  const isDark = theme === 'dark';
  const isPrint = theme === 'print';

  const gradId = isDark
    ? 'scolify-cap-grad-dark'
    : isPrint
    ? 'scolify-cap-grad-print'
    : 'scolify-cap-grad-light';

  const navyStop = isDark ? '#E0F2FE' : isPrint ? '#0F172A' : '#1E3A8A';
  const tealStop = isDark ? '#2DD4BF' : isPrint ? '#0D9488' : '#0D9488';
  const amberColor = isPrint ? '#D97706' : '#F59E0B';
  const ribbonNavy = isDark ? '#FFFFFF' : isPrint ? '#0F172A' : '#1E3A8A';
  const ribbonTeal = isDark ? '#2DD4BF' : '#0D9488';
  const scolTextColor = isDark ? '#FFFFFF' : isPrint ? '#0F172A' : '#1E3A8A';
  const ifyTextColor = isDark ? '#5EEAD4' : '#0D9488';

  const iconSvg = (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0`}
      style={{ background: 'transparent' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="14" y1="8" x2="48" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={navyStop} />
          <stop offset="100%" stopColor={tealStop} />
        </linearGradient>
      </defs>

      {/* Subtle teal back ribbon sweeping from bottom-left to upper-right */}
      <path
        d="M17.5 55.5C17.8 45.8 23.6 38.4 33 33.4C40.4 29.5 45.4 27.6 49 26.8L46.4 33.5C41.8 36.4 36.5 39.2 31.2 43.2C27.2 46.2 25.1 50.2 24.8 55.5H17.5Z"
        fill={ribbonTeal}
      />

      {/* Graduation cap mortarboard */}
      <path
        d="M32 8.5L13 16.5L32 24.5L51 16.5L32 8.5Z"
        fill={`url(#${gradId})`}
      />

      {/* Cap base */}
      <path
        d="M21.5 22.8L32 27.5L42.5 22.8V28.2C42.5 28.2 37.8 31.2 32 34.4C26.2 31.2 21.5 28.2 21.5 28.2V22.8Z"
        fill={`url(#${gradId})`}
      />

      {/* Deep navy front ribbon (with integrated slender tassel from left corner of cap) */}
      <path
        d="M16.2 18.2V26.2"
        stroke={ribbonNavy}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M14.6 26.2C14.6 31.2 17.4 35.6 22.8 38.8L34.2 45.6C37.6 47.6 39.2 50.6 39.4 55.5H46.8C46.4 47.6 42.6 41.8 35.6 37.5L25.4 31.6C21.2 29.2 19.6 27.4 18.8 25.8L14.6 26.2Z"
        fill={ribbonNavy}
      />

      {/* 4-point Warm Amber star accent */}
      <path
        d="M52.5 18.5C52.9 21.8 54.2 23.1 57.5 23.5C54.2 23.9 52.9 25.2 52.5 28.5C52.1 25.2 50.8 23.9 47.5 23.5C50.8 23.1 52.1 21.8 52.5 18.5Z"
        fill={amberColor}
      />
    </svg>
  );

  if (variant === 'icon') {
    return iconSvg;
  }

  const wordmark = (
    <span
      dir="ltr"
      className="inline-flex items-baseline font-extrabold tracking-[-0.03em] leading-none whitespace-nowrap select-none"
      style={{ fontFamily: '"Inter", "Cairo", sans-serif' }}
    >
      <span style={{ color: scolTextColor }}>Scol</span>
      <span className="relative inline-block" style={{ color: ifyTextColor }}>
        {/* Replace dot on 'i' with crisp 4-point amber sparkle star */}
        <span className="relative inline-block">
          ı
          <svg
            viewBox="0 0 12 12"
            fill="none"
            className="w-[0.42em] h-[0.42em] absolute -top-[0.14em] left-1/2 -translate-x-1/2 pointer-events-none"
            aria-hidden="true"
          >
            <path
              d="M6 0.4C6.4 3.6 8.4 5.6 11.6 6C8.4 6.4 6.4 8.4 6 11.6C5.6 8.4 3.6 6.4 0.4 6C3.6 5.6 5.6 3.6 6 0.4Z"
              fill={amberColor}
            />
          </svg>
        </span>
        fy
      </span>
    </span>
  );

  if (variant === 'stacked') {
    return (
      <span
        dir="ltr"
        className="inline-flex flex-col items-center gap-1 bg-transparent shrink-0 select-none"
      >
        {iconSvg}
        <span className="text-xl">{wordmark}</span>
      </span>
    );
  }

  return (
    <span
      dir="ltr"
      className="inline-flex items-center gap-2 bg-transparent shrink-0 select-none"
    >
      {iconSvg}
      <span className="text-[1.35rem] leading-none">{wordmark}</span>
    </span>
  );
};
