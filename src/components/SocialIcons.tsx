import { STORE_CONTACT } from '../data/catalog';

interface SocialIconsProps {
  variant?: 'circle-dark' | 'circle-light' | 'minimal-dark';
  className?: string;
}

export function InstagramBrandIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function FacebookBrandIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
    </svg>
  );
}

export function TikTokBrandIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

export function SocialIcons({
  variant = 'circle-dark',
  className = '',
}: SocialIconsProps) {
  const buttonStyle =
    variant === 'circle-dark'
      ? 'w-9 h-9 rounded-full bg-black text-white hover:bg-neutral-700'
      : variant === 'circle-light'
        ? 'w-9 h-9 rounded-full bg-white text-black hover:bg-neutral-200'
        : 'w-9 h-9 text-black hover:bg-neutral-100';

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <a
        href={STORE_CONTACT.facebookUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`Facebook (${STORE_CONTACT.facebookName})`}
        title={`Facebook: ${STORE_CONTACT.facebookName}`}
        className={`${buttonStyle} inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-black`}
      >
        <FacebookBrandIcon className="w-4 h-4" />
      </a>
      <a
        href={STORE_CONTACT.tiktokUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`TikTok (${STORE_CONTACT.tiktokHandle})`}
        title={`TikTok: ${STORE_CONTACT.tiktokHandle}`}
        className={`${buttonStyle} inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-black`}
      >
        <TikTokBrandIcon className="w-4 h-4" />
      </a>
      <a
        href={STORE_CONTACT.instagramUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`Instagram (${STORE_CONTACT.instagramHandle})`}
        title={`Instagram: ${STORE_CONTACT.instagramHandle}`}
        className={`${buttonStyle} inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-black`}
      >
        <InstagramBrandIcon className="w-4 h-4" />
      </a>
    </div>
  );
}
