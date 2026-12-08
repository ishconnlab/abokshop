import { ArrowLeft } from 'lucide-react';
import { BRAND_LOGO, STORE_CONTACT } from '../data/catalog';
import {
  CategoryFilter,
  CustomerAccount,
  GenderFilter,
  PageRoute,
} from '../types/shop';
import { useTranslation } from '../utils/i18nContext';
import { DesktopNavBar } from './DesktopNavBar';

interface HeaderProps {
  currentPage: PageRoute;
  currentAccount?: CustomerAccount | null;
  breadcrumbs: { label: string; onClick?: () => void }[];
  cartCount: number;
  wishlistCount: number;
  isScrolled: boolean;
  onGoHome: () => void;
  onGoWishlist: () => void;
  onGoAccount: () => void;
  onGoSupport: () => void;
  onOpenCart: () => void;
  onToggleSearch: () => void;
  onNavigateCollection: (gender: GenderFilter, category?: CategoryFilter) => void;
}

export function Header({
  currentPage,
  currentAccount,
  breadcrumbs,
  cartCount,
  wishlistCount,
  isScrolled,
  onGoHome,
  onGoWishlist,
  onGoAccount,
  onGoSupport,
  onOpenCart,
  onToggleSearch,
  onNavigateCollection,
}: HeaderProps) {
  const { t } = useTranslation();

  if (currentPage === 'admin') {
    return null;
  }

  const showDesktopBar = currentPage !== 'home' || isScrolled;
  const showMobileTopBar = currentPage !== 'home' || isScrolled;

  return (
    <>
      {/* Nubikk-style slim top service bar */}
      <div className="bg-black text-white text-xs tracking-wide border-b border-neutral-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-8 flex items-center justify-center sm:justify-between gap-4">
          <p className="truncate sm:hidden text-center font-medium">
            {t('top.announcementMobile')}
          </p>
          <p className="hidden sm:block truncate">
            {t('top.announcementDesktop')}
          </p>
          <div className="hidden sm:flex items-center gap-4 shrink-0">
            <a
              href={STORE_CONTACT.phoneHref}
              className="whitespace-nowrap underline underline-offset-4 hover:text-neutral-300 transition-colors"
            >
              {t('top.concierge')} {STORE_CONTACT.phone}
            </a>
            <span className="text-neutral-600" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              onClick={onGoAccount}
              data-testid="top-account-btn"
              className="whitespace-nowrap uppercase text-[11px] font-bold tracking-[0.14em] hover:text-neutral-300 transition-colors"
            >
              {currentAccount
                ? currentAccount.fullName.split(' ')[0]
                : t('top.account')}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Inner-Page / Scrolled Top Bar (clean centered Nubikk mark, nav lives in MobileBottomDock) */}
      <div
        className={`sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-neutral-200 lg:hidden transition-all duration-200 ${
          showMobileTopBar ? 'block' : 'hidden'
        }`}
      >
        <div className="px-4 h-14 flex items-center justify-between">
          <div className="w-16 flex items-center">
            {currentPage !== 'home' && (
              <button
                type="button"
                onClick={onGoHome}
                aria-label="Back to home"
                className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-black hover:text-neutral-600 py-2"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>{t('top.home')}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onGoHome}
            aria-label="aBOKI' Shop home"
            className="inline-flex items-center justify-center bg-black p-1 focus-visible:outline-2 focus-visible:outline-black"
          >
            <img
              src={BRAND_LOGO}
              alt="aBOKI' Shop"
              className="h-9 w-9 object-contain"
            />
          </button>

          <div className="w-16 flex justify-end">
            <button
              type="button"
              onClick={onGoAccount}
              className="text-[11px] font-bold uppercase tracking-wider text-black underline underline-offset-4"
            >
              {currentAccount ? t('top.orders') : t('top.account')}
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Sticky / Inner-Page Header using shared Nubikk DesktopNavBar with Mega-Menu */}
      <header
        className={`sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-neutral-100 hidden transition-all duration-200 ${
          showDesktopBar ? 'lg:block' : 'lg:hidden'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-6 h-20 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="aBOKI' Shop home"
              className="inline-flex items-center gap-3 shrink-0 focus-visible:outline-2 focus-visible:outline-black"
            >
              <img
                src={BRAND_LOGO}
                alt="aBOKI' Shop"
                className="h-11 w-11 object-contain bg-black p-0.5"
              />
              <span className="text-base font-bold tracking-[0.28em] uppercase text-black whitespace-nowrap">
                aBOKI&apos; SHOP
              </span>
            </button>

            {breadcrumbs.length > 0 && (
              <nav
                aria-label="Breadcrumb"
                className="hidden xl:flex items-center gap-1.5 bg-[#F5F5F5] px-3.5 py-1.5 text-xs text-neutral-600 truncate"
              >
                <button
                  type="button"
                  onClick={onGoHome}
                  className="hover:text-black transition-colors"
                >
                  {t('top.home')}
                </button>
                {breadcrumbs.map((crumb, idx) => (
                  <span key={crumb.label} className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="text-neutral-400">
                      /
                    </span>
                    {crumb.onClick && idx < breadcrumbs.length - 1 ? (
                      <button
                        type="button"
                        onClick={crumb.onClick}
                        className="hover:text-black transition-colors"
                      >
                        {crumb.label}
                      </button>
                    ) : (
                      <span className="font-semibold text-black">
                        {crumb.label}
                      </span>
                    )}
                  </span>
                ))}
              </nav>
            )}
          </div>

          <DesktopNavBar
            variant="header"
            currentPage={currentPage}
            currentAccount={currentAccount}
            cartCount={cartCount}
            wishlistCount={wishlistCount}
            onGoWishlist={onGoWishlist}
            onGoAccount={onGoAccount}
            onGoSupport={onGoSupport}
            onOpenCart={onOpenCart}
            onToggleSearch={onToggleSearch}
            onNavigateCollection={onNavigateCollection}
          />
        </div>
      </header>
    </>
  );
}
