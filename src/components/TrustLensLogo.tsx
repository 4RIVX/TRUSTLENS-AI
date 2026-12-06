import React from 'react';

export type LogoVariant =
  | 'horizontal'
  | 'symbol'
  | 'monochrome'
  | 'light'
  | 'dark';

interface TrustLensLogoProps {
  variant?: LogoVariant;
  size?: number;
  className?: string;
  showTagline?: boolean;
}

/**
 * TRUSTLENS AI geometric brand emblem:
 * Combines a faceted security shield outer perimeter, concentric optical detection lens,
 * cardinal reticle marks, and an integrated 'T' monogram pillar.
 */
export function TrustLensSymbol({
  variant = 'dark',
  size = 28,
  className = '',
}: {
  variant?: LogoVariant;
  size?: number;
  className?: string;
}) {
  const isMono = variant === 'monochrome';
  const isLight = variant === 'light';

  const outerStroke = isMono
    ? 'currentColor'
    : isLight
      ? '#4F5EE3'
      : '#6878F5';
  const lensStroke = isMono
    ? 'currentColor'
    : isLight
      ? '#0E131D'
      : '#F4F6FA';
  const monogramStroke = isMono
    ? 'currentColor'
    : isLight
      ? '#4F5EE3'
      : '#8290FF';
  const subtleFill = isMono
    ? 'none'
    : isLight
      ? 'rgba(79, 94, 227, 0.08)'
      : 'rgba(104, 120, 245, 0.1)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Faceted shield perimeter */}
      <path
        d="M16 2.75L26.75 7.15V15.3C26.75 21.85 22.15 26.95 16 29.25C9.85 26.95 5.25 21.85 5.25 15.3V7.15L16 2.75Z"
        fill={subtleFill}
        stroke={outerStroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Optical lens ring */}
      <circle
        cx="16"
        cy="15.25"
        r="5.6"
        stroke={lensStroke}
        strokeWidth="1.35"
        strokeOpacity={isMono ? 0.85 : 0.9}
      />
      {/* Precision detection reticle ticks */}
      <path
        d="M16 7.5V9.2M16 21.3V23M8.3 15.25H10M22 15.25H23.7"
        stroke={outerStroke}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      {/* Integrated geometric 'T' monogram inside optical core */}
      <path
        d="M12.3 12.6H19.7M16 12.6V19.1"
        stroke={monogramStroke}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TrustLensLogo({
  variant = 'horizontal',
  size = 28,
  className = '',
  showTagline = false,
}: TrustLensLogoProps) {
  if (variant === 'symbol') {
    return <TrustLensSymbol variant="dark" size={size} className={className} />;
  }

  const symbolVariant: LogoVariant =
    variant === 'monochrome'
      ? 'monochrome'
      : variant === 'light'
        ? 'light'
        : 'dark';

  const wordmarkColor =
    variant === 'monochrome'
      ? 'text-current'
      : variant === 'light'
        ? 'text-[#0E131D]'
        : variant === 'dark'
          ? 'text-[#F4F6FA]'
          : 'text-[var(--tl-text)]';

  const aiTagColor =
    variant === 'monochrome'
      ? 'opacity-70'
      : variant === 'light'
        ? 'text-[#4F5EE3]'
        : variant === 'dark'
          ? 'text-[#8290FF]'
          : 'text-[var(--tl-accent)]';

  const taglineColor =
    variant === 'light'
      ? 'text-[#717D93]'
      : variant === 'dark'
        ? 'text-[#929BAA]'
        : 'text-[var(--tl-text-muted)]';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <TrustLensSymbol variant={symbolVariant} size={size} className="shrink-0" />
      <div className="min-w-0 leading-none">
        <div className={`flex items-baseline gap-1 font-semibold tracking-[0.06em] text-[13px] ${wordmarkColor}`}>
          <span>TRUSTLENS</span>
          <span className={`font-mono text-[11px] font-medium tracking-[0.04em] ${aiTagColor}`}>
            AI
          </span>
        </div>
        {showTagline && (
          <div className={`mt-1 text-[10.5px] font-normal tracking-normal ${taglineColor}`}>
            See Through the Deception.
          </div>
        )}
      </div>
    </div>
  );
}
