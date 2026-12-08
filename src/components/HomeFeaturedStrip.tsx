import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { PRODUCTS } from '../data/catalog';
import { CategoryFilter, GenderFilter, Product } from '../types/shop';
import { useTranslation } from '../utils/i18nContext';
import { ProductCard } from './ProductCard';

interface HomeFeaturedStripProps {
  title?: string;
  eyebrow?: string;
  products?: Product[];
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size: number) => void;
  onNavigateCollection: (gender: GenderFilter, category?: CategoryFilter) => void;
}

export function HomeFeaturedStrip({
  title = 'The Monochrome Edit',
  eyebrow = 'Curated Drops',
  products = PRODUCTS,
  wishlistIds,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
  onNavigateCollection,
}: HomeFeaturedStripProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  const scrollTrack = (direction: -1 | 1) => {
    if (!trackRef.current) return;
    const distance = Math.max(trackRef.current.clientWidth * 0.72, 260);
    trackRef.current.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  return (
    <section
      aria-label={title}
      className="py-8 sm:py-10 bg-white border-b border-neutral-200"
    >
      <div className="px-4 sm:px-6 space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-500">
              {eyebrow}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-black mt-0.5">
              {title}
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollTrack(-1)}
                aria-label={`Scroll ${title} left`}
                className="w-8 h-8 rounded-full border border-neutral-300 bg-white text-black inline-flex items-center justify-center hover:bg-black hover:text-white hover:border-black transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(1)}
                aria-label={`Scroll ${title} right`}
                className="w-8 h-8 rounded-full border border-neutral-300 bg-white text-black inline-flex items-center justify-center hover:bg-black hover:text-white hover:border-black transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigateCollection('all', 'all')}
              className="text-xs font-bold uppercase tracking-[0.16em] text-black border-b border-black pb-0.5 hover:text-neutral-600 whitespace-nowrap"
            >
              {t('hero.viewAll')}
            </button>
          </div>
        </div>

        {/* Nubikk-exact 2-up horizontal carousel inside right column on desktop & on mobile */}
        <div
          ref={trackRef}
          className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth no-scrollbar"
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="w-[46%] sm:w-[44%] shrink-0 snap-start"
            >
              <ProductCard
                product={product}
                isWishlisted={wishlistIds.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onSelectProduct={onSelectProduct}
                onQuickAdd={onQuickAdd}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
