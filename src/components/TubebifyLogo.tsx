import React from 'react';

interface TubebifyLogoProps {
  size?: number;
  className?: string;
}

export function TubebifyLogo({ size = 28, className = '' }: TubebifyLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 108 108"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="108" height="108" rx="26" fill="url(#tb-bg)" />
      <rect
        x="1"
        y="1"
        width="106"
        height="106"
        rx="25"
        stroke="#D4AF6A"
        strokeOpacity="0.32"
        strokeWidth="2"
      />
      <path
        d="M38 34C38 31.2 41 29.5 43.4 30.9L73 48.2C75.4 49.6 75.4 53.1 73 54.5L43.4 71.8C41 73.2 38 71.5 38 68.7Z"
        stroke="url(#tb-gold)"
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      <path
        d="M48 47V55.5M55 43V59.5M62 48.5V54"
        stroke="url(#tb-gold-bright)"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path d="M37 79H71" stroke="#D4AF6A" strokeWidth="3.2" strokeLinecap="round" />
      <defs>
        <radialGradient id="tb-bg" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(54 28) rotate(90) scale(80)">
          <stop stopColor="#201B14" />
          <stop offset="0.65" stopColor="#0E0E10" />
          <stop offset="1" stopColor="#070709" />
        </radialGradient>
        <linearGradient id="tb-gold" x1="36" y1="30" x2="76" y2="72" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F3DFB2" />
          <stop offset="0.55" stopColor="#D4AF6A" />
          <stop offset="1" stopColor="#A9823C" />
        </linearGradient>
        <linearGradient id="tb-gold-bright" x1="46" y1="42" x2="64" y2="60" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F7E7C4" />
          <stop offset="1" stopColor="#C9A259" />
        </linearGradient>
      </defs>
    </svg>
  );
}
