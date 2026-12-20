import type { ReactNode } from 'react';
import type { IconComponent } from '../types';

function createIcon(children: ReactNode): IconComponent {
  return function MedievalIcon({ className }: { readonly className?: string }) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        {children}
      </svg>
    );
  };
}

export const MedievalCastleIcon = createIcon(
  <>
    <path d="M3 21V10h3V7h3v3h2V5h2v5h2V7h3v3h3v11Z" />
    <path d="M9 21v-4a3 3 0 0 1 6 0v4" />
  </>,
);

export const MedievalSwordIcon = createIcon(
  <g transform="rotate(45 12 12)">
    <path d="M12 2l2 3v9h-4V5z" />
    <path d="M6 14h12" />
    <path d="M12 14v6" />
    <circle cx="12" cy="21" r="1" />
  </g>,
);

export const MedievalShieldIcon = createIcon(
  <>
    <path d="M12 3l7 2.5V11c0 4.5-2.9 7.7-7 10-4.1-2.3-7-5.5-7-10V5.5z" />
    <path d="M12 7v9" />
  </>,
);

export const MedievalScrollIcon = createIcon(
  <>
    <path d="M6 3h10a2 2 0 0 1 2 2v13a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2z" />
    <path d="M6 3a2 2 0 0 0-2 2v2h2" />
    <path d="M10 8h5M10 12h5M10 16h3" />
  </>,
);

export const MedievalCoinIcon = createIcon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="5.5" strokeDasharray="1.5 2" />
    <path d="M12 8.5v7" />
  </>,
);

export const MedievalCrownIcon = createIcon(
  <>
    <path d="M4 17l-1.2-9 5 3.6L12 5l4.2 6.6 5-3.6L20 17z" />
    <path d="M5 20h14" />
  </>,
);

export const MedievalMoonIcon = createIcon(
  <path d="M20.5 14.8A8.6 8.6 0 1 1 9.2 3.5a7 7 0 0 0 11.3 11.3z" />,
);

export const MedievalCauldronIcon = createIcon(
  <>
    <path d="M4 10h16" />
    <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
    <path d="M8 20l1-2M16 20l-1-2" />
    <path d="M3 8l2 1M21 8l-2 1" />
    <path d="M10 4c0 1-1.2 1.6-1.2 3M14 4c0 1 1.2 1.6 1.2 3" />
  </>,
);

export const MedievalBannerIcon = createIcon(
  <>
    <path d="M6 21V3" />
    <path d="M6 4h11l-2 4 2 4H6" />
  </>,
);

export const MedievalHeartIcon = createIcon(
  <path d="M12 20.5S4.5 16 4.5 10.2A3.9 3.9 0 0 1 12 7.8a3.9 3.9 0 0 1 7.5 2.4c0 5.8-7.5 10.3-7.5 10.3z" />,
);

export const MedievalKeyIcon = createIcon(
  <>
    <circle cx="8" cy="15" r="4" />
    <path d="M11 12l9-9M17 6l3 3M14 9l2 2" />
  </>,
);
