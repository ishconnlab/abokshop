import { Heart, Phone, Search, ShoppingBag, User } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { STORE_CONTACT } from '../data/catalog';
import {
  CategoryFilter,
  CustomerAccount,
  GenderFilter,
  PageRoute,
} from '../types/shop';
import { useTranslation } from '../utils/i18nContext';
import { SocialIcons } from './SocialIcons';

interface DesktopNavBarProps {
  currentPage?: PageRoute;
  currentAccount?: CustomerAccount | null;
  cartCount: number;
  wishlistCount: number;
  onGoWishlist: () => void;
  onGoAccount: () => void;
  onGoSupport: () => void;
  onOpenCart: () => void;
  onToggleSearch: () => void;
  onNavigateCollection: (gender: GenderFilter, category?: CategoryFilter) => void;
  variant?: 'hero' | 'header';
}

type MegaKey = 'men' | 'women' | 'sneakers' | 'support' | null;

export function DesktopNavBar({
  currentPage,
  currentAccount,
  cartCount,
  wishlistCount,
  onGoWishlist,
  onGoAccount,
  onGoSupport,
  onOpenCart,
  onToggleSearch,
  onNavigateCollection,
  variant = 'header',
}: DesktopNavBarProps) {
  const [activeMenu, setActiveMenu] = useState<MegaKey>(null);
  const { t } = useTranslation();

  const navigateAndClose = (gender: GenderFilter, category: CategoryFilter) => {
    setActiveMenu(null);
    onNavigateCollection(gender, category);
  };

  return (
    <div
      className="relative"
      onMouseLeave={() => setActiveMenu(null)}
    >
      <div
        className={`flex items-center justify-between gap-3 xl:gap-5 bg-white text-black px-4 xl:px-6 h-14 border border-neutral-200 ${
          variant === 'header'
            ? 'shadow-[0_4px_20px_rgba(0,0,0,0.06)]'
            : 'shadow-[0_12px_34px_rgba(0,0,0,0.14)]'
        }`}
      >
        <nav
          aria-label={variant === 'hero' ? 'Hero primary navigation' : 'Primary navigation'}
          className="flex items-center gap-3.5 xl:gap-6 text-[13px] xl:text-sm font-semibold tracking-wide text-neutral-800"
        >
          <button
            type="button"
            onMouseEnter={() => setActiveMenu('men')}
            onFocus={() => setActiveMenu('men')}
            onClick={() => navigateAndClose('men', 'all')}
            className="hover:text-black transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-black"
          >
            {t('nav.men')}
          </button>
          <button
            type="button"
            onMouseEnter={() => setActiveMenu('women')}
            onFocus={() => setActiveMenu('women')}
            onClick={() => navigateAndClose('women', 'all')}
            className="hover:text-black transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-black"
          >
            {t('nav.women')}
          </button>
          <button
            type="button"
            onMouseEnter={() => setActiveMenu('sneakers')}
            onFocus={() => setActiveMenu('sneakers')}
            onClick={() => navigateAndClose('all', 'sneakers')}
            className="hover:text-black transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-black"
          >
            {t('nav.sneakers')}
          </button>
          <button
            type="button"
            onMouseEnter={() => setActiveMenu('support')}
            onFocus={() => setActiveMenu('support')}
            onClick={() => {
              setActiveMenu(null);
              onGoSupport();
            }}
            className={`hover:text-black transition-colors whitespace-nowrap shrink-0 py-1 border-b ${
              currentPage === 'support'
                ? 'border-black text-black'
                : 'border-transparent hover:border-black'
            }`}
          >
            {t('nav.sizeGuide')}
          </button>
          <button
            type="button"
            onMouseEnter={() => setActiveMenu('support')}
            onFocus={() => setActiveMenu('support')}
            onClick={() => {
              setActiveMenu(null);
              onGoSupport();
            }}
            className="hover:text-black transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-black"
          >
            {t('nav.contact')}
          </button>
        </nav>

        <div className="flex items-center gap-1 border-l border-neutral-200 pl-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveMenu(null);
              onToggleSearch();
            }}
            aria-label={t('nav.searchAria')}
            className="inline-flex items-center justify-center w-9 h-9 text-black hover:bg-neutral-100 transition-colors"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="nav-account-btn"
            onClick={() => {
              setActiveMenu(null);
              onGoAccount();
            }}
            aria-label={
              currentAccount
                ? `${t('nav.accountAria')} (${currentAccount.fullName})`
                : t('nav.accountAria')
            }
            title={currentAccount ? currentAccount.fullName : t('mobile.yourAccount')}
            className={`relative inline-flex items-center justify-center w-9 h-9 transition-colors ${
              currentPage === 'account'
                ? 'bg-black text-white'
                : 'text-black hover:bg-neutral-100'
            }`}
          >
            <User className="w-4 h-4" aria-hidden="true" />
            {currentAccount && (
              <span
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-1 ring-white"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveMenu(null);
              onGoWishlist();
            }}
            aria-label={`${t('nav.wishlistAria')} (${wishlistCount})`}
            className={`relative inline-flex items-center justify-center w-9 h-9 transition-colors ${
              currentPage === 'wishlist'
                ? 'bg-black text-white'
                : 'text-black hover:bg-neutral-100'
            }`}
          >
            <Heart
              className={`w-4 h-4 ${wishlistCount > 0 ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveMenu(null);
              onOpenCart();
            }}
            aria-label={`${t('nav.cartAria')} (${cartCount})`}
            className="inline-flex items-center gap-1.5 bg-black text-white px-2.5 h-9 text-xs font-bold tracking-wider hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>({cartCount})</span>
          </button>
        </div>
      </div>

      {/* Nubikk-style Two-Column Mega-Menu Dropdown */}
      <AnimatePresence>
        {activeMenu && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="absolute left-0 right-0 top-full mt-1 bg-white text-black border border-neutral-200 shadow-[0_16px_40px_rgba(0,0,0,0.12)] z-50 p-6"
          >
            {activeMenu === 'men' && (
              <div className="grid grid-cols-2 gap-8 text-sm">
                <div className="space-y-2.5 border-r border-neutral-200 pr-6">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                    {t('nav.mensEdit')}
                  </p>
                  <ul className="space-y-2 font-semibold">
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('men', 'all')}
                        className="hover:underline underline-offset-4"
                      >
                        {t('nav.shoes')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('men', 'all')}
                        className="hover:underline underline-offset-4"
                      >
                        {t('nav.newIn')}
                      </button>
                    </li>
                  </ul>
                </div>
                <div className="space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                    {t('nav.silhouettes')}
                  </p>
                  <ul className="space-y-2 text-neutral-700">
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('men', 'sneakers')}
                        className="hover:text-black hover:underline underline-offset-4"
                      >
                        {t('nav.sneakers')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('men', 'boots')}
                        className="hover:text-black hover:underline underline-offset-4"
                      >
                        {t('nav.bootsAndChelsea')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('men', 'all')}
                        className="font-bold text-black hover:underline underline-offset-4"
                      >
                        {t('nav.seeAllMen')}
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {activeMenu === 'women' && (
              <div className="grid grid-cols-2 gap-8 text-sm">
                <div className="space-y-2.5 border-r border-neutral-200 pr-6">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                    {t('nav.womensEdit')}
                  </p>
                  <ul className="space-y-2 font-semibold">
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('women', 'all')}
                        className="hover:underline underline-offset-4"
                      >
                        {t('nav.shoes')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('women', 'all')}
                        className="hover:underline underline-offset-4"
                      >
                        {t('nav.newIn')}
                      </button>
                    </li>
                  </ul>
                </div>
                <div className="space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                    {t('nav.silhouettes')}
                  </p>
                  <ul className="space-y-2 text-neutral-700">
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('women', 'sneakers')}
                        className="hover:text-black hover:underline underline-offset-4"
                      >
                        {t('nav.sneakers')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('women', 'boots')}
                        className="hover:text-black hover:underline underline-offset-4"
                      >
                        {t('nav.archBoots')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('women', 'loafers')}
                        className="hover:text-black hover:underline underline-offset-4"
                      >
                        {t('nav.loafers')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('women', 'all')}
                        className="font-bold text-black hover:underline underline-offset-4"
                      >
                        {t('nav.seeAllWomen')}
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {activeMenu === 'sneakers' && (
              <div className="grid grid-cols-2 gap-8 text-sm">
                <div className="space-y-2.5 border-r border-neutral-200 pr-6">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                    {t('nav.monochromeSneakers')}
                  </p>
                  <ul className="space-y-2 font-semibold">
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('all', 'sneakers')}
                        className="hover:underline underline-offset-4"
                      >
                        {t('nav.allSneakers')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('men', 'sneakers')}
                        className="hover:underline underline-offset-4"
                      >
                        {t('nav.mensSneakers')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('women', 'sneakers')}
                        className="hover:underline underline-offset-4"
                      >
                        {t('nav.womensSneakers')}
                      </button>
                    </li>
                  </ul>
                </div>
                <div className="space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                    {t('nav.otherCategories')}
                  </p>
                  <ul className="space-y-2 text-neutral-700">
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('all', 'boots')}
                        className="hover:text-black hover:underline underline-offset-4"
                      >
                        {t('nav.bootsAndChelsea')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('all', 'loafers')}
                        className="hover:text-black hover:underline underline-offset-4"
                      >
                        {t('nav.loafers')}
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {activeMenu === 'support' && (
              <div className="grid grid-cols-2 gap-8 text-sm">
                <div className="space-y-3 border-r border-neutral-200 pr-6">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                    {t('nav.directConcierge')}
                  </p>
                  <a
                    href={STORE_CONTACT.phoneHref}
                    className="inline-flex items-center gap-2 font-bold text-black hover:underline tabular-nums whitespace-nowrap"
                  >
                    <Phone className="w-4 h-4" aria-hidden="true" />
                    <span>{STORE_CONTACT.phone}</span>
                  </a>
                  <div>
                    <SocialIcons variant="circle-dark" />
                  </div>
                </div>
                <div className="space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                    {t('nav.clientSupport')}
                  </p>
                  <ul className="space-y-2 text-neutral-700">
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveMenu(null);
                          onGoSupport();
                        }}
                        className="hover:text-black hover:underline underline-offset-4"
                      >
                        {t('nav.euSizeGuideFull')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveMenu(null);
                          onGoSupport();
                        }}
                        className="hover:text-black hover:underline underline-offset-4"
                      >
                        {t('nav.deliveryPaymentOptions')}
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
