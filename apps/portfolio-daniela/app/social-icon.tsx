import type { SocialIconId } from '@ugc/shared';

export function SocialIcon({
  name = 'web',
  size = 15,
}: {
  name?: SocialIconId | undefined;
  size?: number;
}) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  switch (name) {
    case 'instagram':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg {...props}>
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      );
    case 'pinterest':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M10 17l2-7m-1.5 2.5a3 3 0 1 1 5-1.5c0 2-1.5 3.5-3.2 3.5" />
        </svg>
      );
    case 'youtube':
      return (
        <svg {...props}>
          <rect x="2.5" y="5" width="19" height="14" rx="4" />
          <path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <path d="M8 11v5M8 8v.01M12 16v-5m0 2a2 2 0 0 1 4 0v3" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg {...props}>
          <path d="M4 20l1.5-4.2A8 8 0 1 1 8.2 18.5z" />
          <path d="M9.5 9.5c.3 1.5 2 3.2 3.5 3.5l1.2-1.2 1.8.8-.6 1.6c-2.6.3-6.2-3.3-5.9-5.9l1.6-.6.8 1.8z" />
        </svg>
      );
    case 'x':
      return (
        <svg {...props}>
          <path d="M4 4l16 16M20 4L4 20" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" />
        </svg>
      );
  }
}
