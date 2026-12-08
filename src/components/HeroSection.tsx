import { motion } from 'motion/react';
import { BRAND_LOGO, HERO_IMAGE } from '../data/catalog';
import {
  CategoryFilter,
  CustomerAccount,
  GenderFilter,
  Product,
} from '../types/shop';
import { CategoryShowcase } from './CategoryShowcase';
import { CraftManifesto } from './CraftSection';
import { DesktopNavBar } from './DesktopNavBar';
import { HomeFeaturedStrip } from './HomeFeaturedStrip';
import { useTranslation } from '../utils/i18nContext';
import { handleProductImageError } from '../utils/shopLogic';

interface HeroSectionProps {
  products: Product[];
  currentAccount?: CustomerAccount | null;
  cartCount: number;
  wishlistCount: number;
  wishlistIds: string[];
  isScrolled: boolean;
  isTopBarOutOfView: boolean;
  onGoHome: () => void;
  onGoWishlist: () => void;
  onGoAccount: () => void;
  onGoSupport: () => void;
  onOpenCart: () => void;
  onToggleSearch: () => void;
  onNavigateCollection: (gender: GenderFilter, category?: CategoryFilter) => void;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size: number) => void;
  onFilterBySize: (size: number) => void;
}

export function HeroSection({
  products,
  currentAccount,
  cartCount,
  wishlistCount,
  wishlistIds,
  isScrolled,
  isTopBarOutOfView,
  onGoHome,
  onGoWishlist,
  onGoAccount,
  onGoSupport,
  onOpenCart,
  onToggleSearch,
  onNavigateCollection,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
  onFilterBySize,
}: HeroSectionProps) {
  const { t } = useTranslation();
  const bootsAndLoafers = products.filter(
    (p) => p.category === 'boots' || p.category === 'loafers'
  ).concat(products.filter((p) => p.category === 'sneakers'));

  return (
    <section id="top" className="bg-white">
      <div className="grid grid-cols-1 lg:grid-cols-2 lg:h-[calc(100vh-32px)] lg:min-h-[680px] lg:overflow-hidden">
        {/* LEFT 50% Pinned Campaign Hero on Desktop, Full-Bleed Mobile Top Hero */}
        <div className="relative h-[calc(100svh-32px)] min-h-[580px] max-h-[840px] lg:h-full lg:max-h-none bg-[#F5F5F5] overflow-hidden">
          <img
            src={HERO_IMAGE}
            alt="aBOKI' Shop monochrome leather sneakers and Chelsea boots on architectural concrete"
            onError={handleProductImageError}
            referrerPolicy="no-referrer"
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />

          <div
            className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/30"
            aria-hidden="true"
          />

          {/* Mobile Top Centered Brand Mark + Desktop Top-Left Brand Mark */}
          <div className="absolute top-5 inset-x-0 lg:inset-x-auto lg:top-6 lg:left-7 z-10 flex justify-center lg:justify-start">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="aBOKI' Shop home"
              className="inline-flex items-center justify-center bg-black p-1 focus-visible:outline-2 focus-visible:outline-white shadow-sm"
            >
              <img
                src={BRAND_LOGO}
                alt="aBOKI' Shop"
                onError={handleProductImageError}
                className="h-11 w-11 lg:h-12 lg:w-12 object-contain"
              />
            </button>
          </div>

          {/* Dual Pill CTAs pinned bottom-center matching Nubikk mobile & desktop */}
          <div className="absolute bottom-[88px] lg:bottom-8 inset-x-4 z-10 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigateCollection('men', 'all')}
              className="min-h-[44px] px-7 sm:px-8 rounded-full bg-black text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 shadow-md"
            >
              {t('hero.shopMen')}
            </button>
            <button
              type="button"
              onClick={() => onNavigateCollection('women', 'all')}
              className="min-h-[44px] px-7 sm:px-8 rounded-full bg-white text-black border border-neutral-200 text-xs font-bold uppercase tracking-[0.16em] hover:bg-neutral-100 transition-colors whitespace-nowrap shrink-0 shadow-md"
            >
              {t('hero.shopWomen')}
            </button>
          </div>
        </div>

        {/* Fixed Floating Desktop Navbar over Right Column matching Nubikk (smoothly adjusts top when announcement bar scrolls past) */}
        {!isScrolled && (
          <div
            className={`hidden lg:block fixed right-6 w-[calc(50%-48px)] max-w-[664px] z-40 transition-[top] duration-200 ${
              isTopBarOutOfView ? 'top-4' : 'top-12'
            }`}
          >
            <DesktopNavBar
              variant="hero"
              currentPage="home"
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
        )}

        {/* RIGHT 50% Scrollable Editorial Column on Desktop matching nubikk.com */}
        <div
          data-testid="home-right-scroll"
          className="bg-white lg:h-full lg:overflow-y-auto scroll-smooth relative"
        >

          {/* Right Module 1: Solid Black Hero Statement Block */}
          <div className="bg-black text-white px-6 sm:px-10 py-12 lg:py-10 lg:h-[calc(100vh-32px)] lg:min-h-[680px] flex flex-col justify-between items-center text-center">
            <div className="hidden lg:block h-14 shrink-0" aria-hidden="true" />

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="my-auto py-4 lg:py-8 max-w-md mx-auto space-y-4"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-neutral-300">
                {t('hero.eyebrow')}
              </p>
              <h1
                className="font-bold tracking-tight text-white uppercase leading-[1.06]"
                style={{
                  fontSize: 'clamp(1.9rem, 3.2vw, 3.15rem)',
                  textWrap: 'balance',
                }}
              >
                {t('hero.headline')}
              </h1>
            </motion.div>

            <div className="flex items-center justify-center gap-8 pb-1 lg:pb-3">
              <button
                type="button"
                onClick={() => onNavigateCollection('all', 'all')}
                className="text-xs font-bold uppercase tracking-[0.2em] text-white border-b border-white pb-1.5 hover:text-neutral-300 hover:border-neutral-300 transition-colors min-h-[44px] inline-flex items-center whitespace-nowrap"
              >
                {t('hero.shopCollection')}
              </button>
            </div>
          </div>

          {/* Right Module 2: Nubikk 2-up Product Carousel */}
          <HomeFeaturedStrip
            title={t('hero.jaseTitle')}
            eyebrow={t('hero.curatedDrops')}
            products={products}
            wishlistIds={wishlistIds}
            onToggleWishlist={onToggleWishlist}
            onSelectProduct={onSelectProduct}
            onQuickAdd={onQuickAdd}
            onNavigateCollection={onNavigateCollection}
          />

          {/* Right Module 3: Sneaker Editorial Banner */}
          <div className="relative aspect-[4/3] sm:aspect-[16/10] bg-black overflow-hidden border-b border-neutral-200">
            <img
              src="/src/assets/images/shoe_jase_morris_white_1796545250744.jpg"
              alt="aBOKI' Shop Jase Morris monochrome calfskin sneakers"
              onError={handleProductImageError}
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-105"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/15"
              aria-hidden="true"
            />
            <div className="absolute inset-0 p-6 sm:p-8 flex flex-col items-center justify-end text-center gap-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-neutral-300">
                {t('hero.archiveEyebrow')}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold uppercase tracking-tight text-white">
                {t('hero.archiveTitle')}
              </h2>
              <button
                type="button"
                onClick={() => onNavigateCollection('all', 'sneakers')}
                className="text-xs font-bold uppercase tracking-[0.2em] text-white border-b border-white pb-1 hover:text-neutral-300 transition-colors"
              >
                {t('hero.shopSneakers')}
              </button>
            </div>
          </div>

          {/* Right Module 4: 2×2 Spaced-Letter Category Tiles */}
          <CategoryShowcase
            columns={2}
            onSelectCategory={onNavigateCollection}
          />

          {/* Right Module 5: Second 2-up Carousel (Boots & Tailored Icons) */}
          <HomeFeaturedStrip
            title={t('hero.bootsTitle')}
            eyebrow={t('hero.atelierHighlights')}
            products={bootsAndLoafers}
            wishlistIds={wishlistIds}
            onToggleWishlist={onToggleWishlist}
            onSelectProduct={onSelectProduct}
            onQuickAdd={onQuickAdd}
            onNavigateCollection={onNavigateCollection}
          />

          {/* Right Module 6: Lightness Manifesto + Quick EU Size 36–46 Filter */}
          <CraftManifesto
            onFilterBySize={onFilterBySize}
            onGoSupport={onGoSupport}
          />
        </div>
      </div>
    </section>
  );
}
