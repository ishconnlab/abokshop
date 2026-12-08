import { Check, ChevronLeft, ChevronRight, Heart, Plus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { EU_SIZES } from '../data/catalog';
import { Product } from '../types/shop';
import { formatCurrency, handleProductImageError } from '../utils/shopLogic';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  preferredSize?: number;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size: number) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  preferredSize,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
}: ProductCardProps) {
  const [sizePopoverOpen, setSizePopoverOpen] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!sizePopoverOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSizePopoverOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sizePopoverOpen]);

  const slides = useMemo(() => {
    const raw = product.gallery?.length ? product.gallery : [product.image];
    return Array.from(new Set(raw));
  }, [product.gallery, product.image]);

  const defaultQuickSize =
    preferredSize && product.sizes.includes(preferredSize)
      ? preferredSize
      : product.sizes[Math.floor(product.sizes.length / 2)];

  const handleQuickStep = (e: React.MouseEvent, dir: -1 | 1) => {
    e.stopPropagation();
    setSlideIndex((prev) => (prev + dir + slides.length) % slides.length);
  };

  const triggerAddedFeedback = (size: number) => {
    onQuickAdd(product, size);
    setJustAdded(true);
    setSizePopoverOpen(false);
    window.setTimeout(() => setJustAdded(false), 1100);
  };

  const discountSavings =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? product.compareAtPrice - product.price
      : 0;
  const displayBadge =
    discountSavings > 0 ? `Save ${formatCurrency(discountSavings)}` : product.tag;

  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="group flex flex-col justify-between bg-white"
    >
      <div>
        <div className="relative aspect-[4/5] bg-[#F5F5F5] overflow-hidden">
          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            aria-label={`View details for ${product.name}`}
            className="block w-full h-full text-left focus-visible:outline-2 focus-visible:outline-black"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.img
                key={slides[slideIndex]}
                src={slides[slideIndex]}
                alt={`${product.name} — ${product.subtitle}`}
                onError={handleProductImageError}
                referrerPolicy="no-referrer"
                loading="eager"
                decoding="async"
                initial={{ opacity: 0.72, scale: 1.01 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.72 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="w-full h-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
              />
            </AnimatePresence>
          </button>

          {displayBadge && (
            <span className="pointer-events-none absolute top-2 left-2 sm:top-2.5 sm:left-2.5 bg-[#EAEAEA]/95 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.08em] text-black">
              {displayBadge}
            </span>
          )}

          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-label={`${isWishlisted ? 'Remove' : 'Save'} ${product.name} ${isWishlisted ? 'from' : 'to'} wishlist`}
            aria-pressed={isWishlisted}
            className={`absolute top-2 right-2 w-8 h-8 rounded-full inline-flex items-center justify-center transition-all duration-200 ${
              isWishlisted
                ? 'bg-black text-white opacity-100'
                : 'bg-white/75 text-black opacity-85 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-black hover:text-white'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>

          {/* Subtle Left/Right Image Slide Controls (visible on hover on desktop) */}
          {slides.length > 1 && !sizePopoverOpen && (
            <>
              <button
                type="button"
                onClick={(e) => handleQuickStep(e, -1)}
                aria-label={`Previous view of ${product.name}`}
                className="hidden sm:inline-flex opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-black items-center justify-center shadow-sm hover:bg-black hover:text-white"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(e) => handleQuickStep(e, 1)}
                aria-label={`Next view of ${product.name}`}
                className="hidden sm:inline-flex opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-black items-center justify-center shadow-sm hover:bg-black hover:text-white"
              >
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </>
          )}

          {/* Nubikk-signature circular quick-add '+' trigger */}
          {!sizePopoverOpen && (
            <button
              type="button"
              data-testid={`quick-add-trigger-${product.id}`}
              onClick={() => {
                if (preferredSize && product.sizes.includes(preferredSize)) {
                  triggerAddedFeedback(preferredSize);
                } else {
                  setSizePopoverOpen(true);
                }
              }}
              aria-label={`Quick add ${product.name} (EU ${defaultQuickSize}) to bag`}
              className={`absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full shadow-sm border inline-flex items-center justify-center transition-all duration-200 ${
                justAdded
                  ? 'bg-black text-white border-black scale-95'
                  : 'bg-white/95 text-black border-neutral-200 hover:bg-black hover:text-white hover:border-black'
              }`}
            >
              {justAdded ? (
                <Check className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          )}

          {/* Nubikk Bottom Carousel Progress Track */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-neutral-200/80"
            aria-hidden="true"
          >
            <div
              className="h-full bg-black transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{
                width: `${100 / Math.max(slides.length, 1)}%`,
                transform: `translateX(${slideIndex * 100}%)`,
              }}
            />
          </div>

          {/* Desktop Quick EU Size Inline Tray */}
          <AnimatePresence>
            {sizePopoverOpen && (
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 20, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="hidden sm:block absolute inset-x-0 bottom-0 bg-white/95 backdrop-blur-sm border-t border-neutral-200 p-2.5 z-10"
                role="group"
                aria-label={`Quick select EU size for ${product.name}`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">
                    Select EU Size
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizePopoverOpen(false)}
                    className="text-[10px] font-bold uppercase tracking-wider text-black underline"
                  >
                    Close
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => triggerAddedFeedback(size)}
                      className="min-w-[34px] h-8 px-1.5 rounded-lg text-xs font-semibold tabular-nums border border-neutral-300 bg-white text-black hover:bg-black hover:text-white hover:border-black transition-colors"
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Minimal Nubikk Card Copy: Title + Euro Price (Compare-at strikethrough + active price) */}
        <div className="pt-2.5 flex flex-col gap-0.5">
          <h3 className="text-[13px] sm:text-[15px] font-normal sm:font-medium text-black leading-snug line-clamp-1">
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="text-left hover:underline underline-offset-4 block w-full truncate"
            >
              {product.name}
            </button>
          </h3>

          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[12px] sm:text-sm tabular-nums">
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="line-through text-neutral-600">
                {formatCurrency(product.compareAtPrice)}
              </span>
            )}
            <span className="font-semibold text-black">
              {formatCurrency(product.price)}
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Nubikk Quick-Size Bottom Sheet (clean 4-col rounded-2xl EU 36-46 picker) */}
      <AnimatePresence>
        {sizePopoverOpen && (
          <div
            className="sm:hidden fixed inset-0 z-[90] flex flex-col justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={`Choose EU size for ${product.name}`}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setSizePopoverOpen(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
              aria-hidden="true"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'tween', duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 bg-white rounded-t-3xl px-5 pt-4 pb-7 space-y-4 shadow-2xl border-t border-neutral-200"
            >
              <div className="w-10 h-1 bg-neutral-300 rounded-full mx-auto" aria-hidden="true" />

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={product.image}
                    alt={product.name}
                    onError={handleProductImageError}
                    className="w-14 h-16 object-cover bg-[#F5F5F5] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-base font-medium text-black truncate">
                      {product.name}
                    </p>
                    <p className="text-xs text-neutral-500 truncate">
                      {product.subtitle}
                    </p>
                    <div className="flex items-center gap-2 text-xs tabular-nums mt-0.5">
                      {product.compareAtPrice && product.compareAtPrice > product.price && (
                        <span className="line-through text-neutral-600">
                          {formatCurrency(product.compareAtPrice)}
                        </span>
                      )}
                      <span className="font-bold text-black">
                        {formatCurrency(product.price)}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSizePopoverOpen(false)}
                  aria-label="Close quick size sheet"
                  className="w-9 h-9 rounded-full border border-neutral-200 inline-flex items-center justify-center text-black shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-neutral-600">
                  Select EU Size to Add to Bag
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {EU_SIZES.map((size) => {
                    const available = product.sizes.includes(size);
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={!available}
                        onClick={() => triggerAddedFeedback(size)}
                        className={`relative h-12 rounded-2xl border text-sm tabular-nums transition-colors overflow-hidden ${
                          available
                            ? 'border-neutral-300 bg-white text-black font-medium active:bg-black active:text-white hover:border-black'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-300 cursor-not-allowed'
                        }`}
                      >
                        {!available && (
                          <svg
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            className="absolute inset-0 w-full h-full pointer-events-none text-neutral-300"
                            aria-hidden="true"
                          >
                            <line
                              x1="0"
                              y1="100"
                              x2="100"
                              y2="0"
                              stroke="currentColor"
                              strokeWidth="1.5"
                            />
                          </svg>
                        )}
                        <span className="relative z-10">{size}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </article>
  );
}
