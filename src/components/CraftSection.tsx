import { BRAND_LOGO, EU_SIZES, STORE_CONTACT } from '../data/catalog';
import { useTranslation } from '../utils/i18nContext';
import { SocialIcons } from './SocialIcons';
import { handleProductImageError } from '../utils/shopLogic';

interface CraftSectionProps {
  onFilterBySize: (size: number) => void;
  onGoSupport: () => void;
}

const LOOKBOOK_TILES = [
  {
    alt: 'Jase Morris white leather & suede sneaker lookbook',
    image: '/src/assets/images/shoe_jase_morris_white_1796545250744.jpg',
    label: 'Jase Morris',
  },
  {
    alt: 'Jase Ease black suede sneaker lookbook',
    image: '/src/assets/images/shoe_jagger_runner_black_1796540646332.jpg',
    label: 'Jase Ease',
  },
  {
    alt: 'Logan Chad obsidian black Chelsea boot lookbook',
    image: '/src/assets/images/shoe_logan_chelsea_black_1796540647407.jpg',
    label: 'Logan Chad',
  },
  {
    alt: 'Lizzy Lynn black architectural boot lookbook',
    image: '/src/assets/images/shoe_lizzy_lynn_boot_1796545251481.jpg',
    label: 'Lizzy Lynn',
  },
];

export function CraftManifesto({
  onFilterBySize,
  onGoSupport,
}: CraftSectionProps) {
  const { t } = useTranslation();

  return (
    <section
      id="craft"
      aria-labelledby="craft-heading"
      className="bg-white px-5 sm:px-8 py-12 sm:py-16 text-center space-y-5"
    >
      <div className="inline-flex bg-black p-1.5 mx-auto">
        <img
          src={BRAND_LOGO}
          alt="aBOKI' Shop"
          onError={handleProductImageError}
          className="h-9 w-9 object-contain"
        />
      </div>

      <h2
        id="craft-heading"
        className="text-2xl sm:text-3xl font-bold tracking-tight text-black"
        style={{ textWrap: 'balance' }}
      >
        {t('craft.heading')}
      </h2>

      <p className="text-sm text-neutral-600 leading-relaxed max-w-md mx-auto">
        {t('craft.body')}
      </p>

      <div className="pt-1">
        <button
          type="button"
          onClick={onGoSupport}
          className="text-xs font-bold uppercase tracking-[0.18em] text-black border-b border-black pb-1 hover:text-neutral-600 transition-colors"
        >
          {t('craft.storyCta')}
        </button>
      </div>

      {/* Quick Shop by EU Size strip */}
      <div className="pt-6 border-t border-neutral-200 space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
          {t('craft.quickSizeLabel')}
        </p>
        <div
          role="group"
          aria-label="Quick shop by EU size"
          className="flex flex-wrap justify-center gap-1.5"
        >
          {EU_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onFilterBySize(size)}
              aria-label={`Shop EU Size ${size}`}
              className="min-w-[42px] min-h-[38px] px-2 rounded-lg border border-neutral-300 bg-white text-xs font-semibold tabular-nums text-black hover:bg-black hover:text-white hover:border-black transition-colors"
            >
              {size}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AsSeenOnSection() {
  const { t } = useTranslation();

  return (
    <section
      aria-label="As Seen On community lookbook"
      className="bg-white border-t border-neutral-200"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-black">
          {t('craft.asSeenOn')}
        </p>
        <SocialIcons variant="minimal-dark" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-neutral-200 border-t border-neutral-200">
        {LOOKBOOK_TILES.map((tile) => (
          <a
            key={tile.label}
            href={STORE_CONTACT.instagramUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`View ${tile.label} on Instagram`}
            className="group relative aspect-square bg-[#F5F5F5] overflow-hidden block focus-visible:outline-2 focus-visible:outline-black"
          >
            <img
              src={tile.image}
              alt={tile.alt}
              onError={handleProductImageError}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
            />
            <div
              className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent p-3 sm:p-4"
              aria-hidden="true"
            />
            <span className="absolute bottom-2.5 left-3 right-3 text-[11px] font-medium tracking-wide text-white truncate">
              {tile.label}
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
