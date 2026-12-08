import { ArrowLeft, ChevronRight, Globe, Phone } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { BRAND_LOGO, EU_SIZES, STORE_CONTACT } from '../data/catalog';
import { CategoryFilter, CustomerAccount, GenderFilter } from '../types/shop';
import { AppLanguage, SUPPORTED_LANGUAGES } from '../utils/i18n';
import { useTranslation } from '../utils/i18nContext';
import { SocialIcons } from './SocialIcons';

interface MobileNavDrawerProps {
  isOpen: boolean;
  currentAccount?: CustomerAccount | null;
  wishlistCount: number;
  onClose: () => void;
  onGoHome: () => void;
  onGoWishlist: () => void;
  onGoAccount: () => void;
  onGoSupport: () => void;
  onOpenChat: () => void;
  onNavigateCollection: (gender: GenderFilter, category?: CategoryFilter) => void;
  onQuickSizeFilter: (size: number) => void;
}

type SubmenuKey = 'men' | 'women' | 'sneakers' | 'boots';

export function MobileNavDrawer({
  isOpen,
  currentAccount,
  wishlistCount,
  onClose,
  onGoHome,
  onGoWishlist,
  onGoAccount,
  onGoSupport,
  onOpenChat,
  onNavigateCollection,
  onQuickSizeFilter,
}: MobileNavDrawerProps) {
  const [activeSubmenu, setActiveSubmenu] = useState<SubmenuKey | null>(null);
  const { language, setLanguage, t } = useTranslation();

  useEffect(() => {
    if (!isOpen) {
      setActiveSubmenu(null);
    }
  }, [isOpen]);

  const handleFilterClick = (gender: GenderFilter, category: CategoryFilter = 'all') => {
    onNavigateCollection(gender, category);
    onClose();
  };

  const submenuMeta: Record<
    SubmenuKey,
    {
      title: string;
      items: { label: string; gender: GenderFilter; category: CategoryFilter }[];
    }
  > = {
    men: {
      title: 'MEN',
      items: [
        { label: "Shop All Men's", gender: 'men', category: 'all' },
        { label: "Men's Sneakers", gender: 'men', category: 'sneakers' },
        { label: "Men's Chelsea & Boots", gender: 'men', category: 'boots' },
        { label: "Men's Loafers", gender: 'men', category: 'loafers' },
      ],
    },
    women: {
      title: 'WOMEN',
      items: [
        { label: "Shop All Women's", gender: 'women', category: 'all' },
        { label: "Women's Sneakers", gender: 'women', category: 'sneakers' },
        { label: "Women's Boots", gender: 'women', category: 'boots' },
        { label: "Women's Loafers", gender: 'women', category: 'loafers' },
      ],
    },
    sneakers: {
      title: 'SNEAKERS',
      items: [
        { label: 'All Monochrome Sneakers', gender: 'all', category: 'sneakers' },
        { label: "Women's Sneakers", gender: 'women', category: 'sneakers' },
        { label: "Men's Sneakers", gender: 'men', category: 'sneakers' },
      ],
    },
    boots: {
      title: 'BOOTS & LOAFERS',
      items: [
        { label: 'All Monochrome Footwear', gender: 'all', category: 'all' },
        { label: 'Chelsea & Architectural Boots', gender: 'all', category: 'boots' },
        { label: 'Welt Loafers', gender: 'all', category: 'loafers' },
      ],
    },
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="fixed inset-0 z-[60] bg-white text-black lg:hidden flex flex-col justify-between overflow-y-auto pb-28"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          {/* Centered Brand Mark matching Nubikk mobile overlay */}
          <div>
            <div className="pt-7 pb-10 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  onGoHome();
                  onClose();
                }}
                aria-label="aBOKI' Shop home"
                className="inline-flex items-center justify-center bg-black p-1 focus-visible:outline-2 focus-visible:outline-black"
              >
                <img
                  src={BRAND_LOGO}
                  alt="aBOKI' Shop"
                  className="h-11 w-11 object-contain"
                />
              </button>
            </div>

            {activeSubmenu === null ? (
              <div className="px-9">
                {/* Primary Bold Uppercase Stack with inline '>' chevrons */}
                <nav aria-label="Primary collections" className="space-y-5">
                  {(
                    [
                      { key: 'men', label: t('nav.men').toUpperCase() },
                      { key: 'women', label: t('nav.women').toUpperCase() },
                      { key: 'sneakers', label: t('nav.sneakers').toUpperCase() },
                      { key: 'boots', label: t('nav.bootsAndChelsea').toUpperCase() },
                    ] as { key: SubmenuKey; label: string }[]
                  ).map((item) => (
                    <div key={item.key}>
                      <button
                        type="button"
                        onClick={() => setActiveSubmenu(item.key)}
                        className="inline-flex items-center gap-3 text-2xl font-bold uppercase tracking-[0.04em] text-black hover:text-neutral-600 transition-colors py-1"
                      >
                        <span>{item.label}</span>
                        <ChevronRight
                          className="w-5 h-5 text-neutral-700"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  ))}
                </nav>

                {/* Secondary Quiet Uppercase Links matching Nubikk drawer */}
                <div className="mt-14 space-y-4">
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        onGoWishlist();
                        onClose();
                      }}
                      className="text-[13px] font-medium uppercase tracking-[0.09em] text-neutral-600 hover:text-black transition-colors py-1"
                    >
                      {t('mobile.wishlist')}
                      {wishlistCount > 0 ? ` (${wishlistCount})` : ''}
                    </button>
                  </div>
                  <div>
                    <button
                      type="button"
                      data-testid="mobile-drawer-account-btn"
                      onClick={() => {
                        onGoAccount();
                        onClose();
                      }}
                      className="text-[13px] font-semibold uppercase tracking-[0.09em] text-black hover:text-neutral-600 transition-colors py-1"
                    >
                      {currentAccount
                        ? `${t('mobile.yourAccount')} (${currentAccount.fullName.split(' ')[0]})`
                        : t('mobile.yourAccount')}
                    </button>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        onGoSupport();
                        onClose();
                      }}
                      className="text-[13px] font-medium uppercase tracking-[0.09em] text-neutral-600 hover:text-black transition-colors py-1"
                    >
                      {t('mobile.euSizeGuide')}
                    </button>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => handleFilterClick('all', 'all')}
                      className="text-[13px] font-medium uppercase tracking-[0.09em] text-neutral-600 hover:text-black transition-colors py-1"
                    >
                      {t('mobile.about')}
                    </button>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChat();
                        onClose();
                      }}
                      className="text-[13px] font-medium uppercase tracking-[0.09em] text-neutral-600 hover:text-black transition-colors py-1"
                    >
                      {t('mobile.liveChat')}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="px-9 space-y-6">
                <button
                  type="button"
                  onClick={() => setActiveSubmenu(null)}
                  className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-neutral-600 hover:text-black py-1"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>{t('mobile.backToMenu')}</span>
                </button>

                <h2 className="text-2xl font-bold uppercase tracking-[0.05em] text-black border-b border-neutral-200 pb-3">
                  {submenuMeta[activeSubmenu].title}
                </h2>

                <div className="space-y-2">
                  {submenuMeta[activeSubmenu].items.map((sub) => (
                    <button
                      key={sub.label}
                      type="button"
                      onClick={() => handleFilterClick(sub.gender, sub.category)}
                      className="w-full flex items-center justify-between py-3 text-base font-semibold text-black border-b border-neutral-100 hover:pl-1 transition-all"
                    >
                      <span>{sub.label}</span>
                      <ChevronRight
                        className="w-4 h-4 text-neutral-500"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>

                <div className="pt-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-500 pb-3">
                    Filter by EU Size
                  </p>
                  <div className="grid grid-cols-6 gap-2">
                    {EU_SIZES.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => {
                          onQuickSizeFilter(size);
                          onClose();
                        }}
                        className="min-h-[42px] rounded-md border border-neutral-300 text-xs font-semibold tabular-nums hover:bg-black hover:text-white hover:border-black transition-colors"
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Subtle Concierge, Language Switcher & Social Footer inside Drawer */}
          <div className="px-9 pt-8 mt-8 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <a
                href={STORE_CONTACT.phoneHref}
                className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-neutral-700 hover:text-black tabular-nums whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{STORE_CONTACT.phone}</span>
              </a>
              <div className="inline-flex items-center rounded-full border border-neutral-300 px-2.5 py-1 text-xs font-semibold text-black">
                <Globe className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
                <label htmlFor="mobile-language-select" className="sr-only">
                  {t('footer.languageLabel')}
                </label>
                <select
                  id="mobile-language-select"
                  data-testid="mobile-language-select"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                  className="bg-transparent text-xs font-semibold text-black focus:outline-none cursor-pointer"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.short}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <SocialIcons variant="circle-dark" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
