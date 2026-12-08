import {
  ArrowLeft,
  ArrowUp,
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Plus,
  ShoppingBag,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { EU_SIZES, STORE_CONTACT } from '../data/catalog';
import { CategoryFilter, GenderFilter, Product } from '../types/shop';
import { formatCurrency, handleProductImageError } from '../utils/shopLogic';
import { CategoryShowcase } from './CategoryShowcase';

interface ProductDetailPageProps {
  product: Product;
  products: Product[];
  selectedSize: number | null;
  onSelectSize: (size: number | null) => void;
  isSizeSheetOpen: boolean;
  onCloseSizeSheet: () => void;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onAddToBag: (product: Product, size: number) => void;
  onSelectProduct: (product: Product) => void;
  onBackToCollection: () => void;
  onGoSupport: () => void;
  onSelectCategory: (gender: GenderFilter, category: CategoryFilter) => void;
}

type AccordionKey = 'note' | 'specs' | 'fit' | 'delivery';

export function ProductDetailPage({
  product,
  products,
  selectedSize,
  onSelectSize,
  isSizeSheetOpen,
  onCloseSizeSheet,
  isWishlisted,
  onToggleWishlist,
  onAddToBag,
  onSelectProduct,
  onBackToCollection,
  onGoSupport,
  onSelectCategory,
}: ProductDetailPageProps) {
  const [sizeError, setSizeError] = useState(false);
  const [openSection, setOpenSection] = useState<AccordionKey | null>('note');
  const [slideIndex, setSlideIndex] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const galleryImages = useMemo(
    () =>
      product.gallery && product.gallery.length > 0
        ? product.gallery
        : [product.image],
    [product]
  );

  // Calibrated EU size grid matching Nubikk PDP (Men 39–46 = 2x4, Women 36–43 = 2x4, Unisex 36–46, Accessories custom)
  const displaySizes = useMemo(() => {
    if (product.category === 'accessories') {
      return product.sizes;
    }
    if (product.gender === 'men') {
      return [39, 40, 41, 42, 43, 44, 45, 46];
    }
    if (product.gender === 'women') {
      return [36, 37, 38, 39, 40, 41, 42, 43];
    }
    return [...EU_SIZES];
  }, [product]);

  useEffect(() => {
    setSizeError(false);
    setOpenSection('note');
    setSlideIndex(0);
  }, [product.id]);

  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 260);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isSizeSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseSizeSheet();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSizeSheetOpen, onCloseSizeSheet]);

  const handleDesktopSubmit = () => {
    if (selectedSize === null) {
      setSizeError(true);
      document
        .getElementById('pdp-size-picker')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSizeError(false);
    onAddToBag(product, selectedSize);
  };

  const toggleAccordion = (key: AccordionKey) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const swatchSiblings = useMemo(() => {
    const sameGroup = products.filter(
      (p) => p.id !== product.id && p.colorGroup && p.colorGroup === product.colorGroup
    );
    const sameCategory = products.filter(
      (p) =>
        p.id !== product.id &&
        p.category === product.category &&
        !sameGroup.some((s) => s.id === p.id)
    );
    return [...sameGroup, ...sameCategory].slice(0, 3);
  }, [product, products]);

  // Accessories first ("Nova Socks 2-Pack", "James Belt") + complementary footwear for MAKE YOUR LOOK COMPLETE
  const completeLookItems = useMemo(() => {
    const accessories = products.filter(
      (p) => p.category === 'accessories' && p.id !== product.id
    );
    const others = products.filter(
      (p) =>
        p.category !== 'accessories' &&
        p.id !== product.id &&
        p.category !== product.category
    );
    const fallback = products.filter(
      (p) => p.id !== product.id && !accessories.some((a) => a.id === p.id)
    );
    return [...accessories, ...others, ...fallback].slice(0, 4);
  }, [product, products]);

  const hasSale =
    typeof product.compareAtPrice === 'number' &&
    product.compareAtPrice > product.price;

  return (
    <div className="bg-white pb-24 lg:pb-0">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-2 sm:pt-6 pb-12 sm:pb-16">
        {/* Compact Back button */}
        <button
          type="button"
          onClick={onBackToCollection}
          className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-600 hover:text-black mb-3 sm:mb-5 min-h-[32px]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Collection</span>
        </button>

        {/* Main 2-Column Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 items-start">
          {/* LEFT STUDIO GALLERY — edge-to-edge full bleed on mobile so Title & Price stay above the fold */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative -mx-4 sm:mx-0 bg-[#F5F5F5] aspect-[4/3.4] sm:aspect-[5/4] overflow-hidden">
              {product.tag && (
                <span className="absolute top-3 left-4 z-10 bg-[#EAEAEA]/95 px-2.5 py-1 text-[11px] font-medium text-neutral-800 tracking-wide">
                  {product.tag}
                </span>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${product.id}-slide-${slideIndex}`}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="w-full h-full"
                >
                  <img
                    src={galleryImages[slideIndex]}
                    alt={`${product.name} — view ${slideIndex + 1}`}
                    onError={handleProductImageError}
                    referrerPolicy="no-referrer"
                    fetchPriority="high"
                    decoding="async"
                    className="w-full h-full object-cover object-center"
                  />
                </motion.div>
              </AnimatePresence>

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSlideIndex((prev) =>
                        prev === 0 ? galleryImages.length - 1 : prev - 1
                      )
                    }
                    aria-label="Previous product image"
                    className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 text-black inline-flex items-center justify-center shadow-sm hover:bg-white transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSlideIndex((prev) => (prev + 1) % galleryImages.length)
                    }
                    aria-label="Next product image"
                    className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 text-black inline-flex items-center justify-center shadow-sm hover:bg-white transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </>
              )}

              {/* Nubikk-exact 2px bottom progress track */}
              {galleryImages.length > 1 && (
                <div
                  className="absolute inset-x-0 bottom-0 grid gap-0.5 h-[3px] bg-neutral-200/80"
                  style={{
                    gridTemplateColumns: `repeat(${galleryImages.length}, minmax(0, 1fr))`,
                  }}
                >
                  {galleryImages.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      aria-label={`View photo ${idx + 1}`}
                      className={`h-full transition-colors ${
                        idx === slideIndex ? 'bg-black' : 'bg-transparent hover:bg-neutral-400'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Clean Studio Thumbnail Strip on Desktop/Tablet */}
            {galleryImages.length > 1 && (
              <div className="hidden sm:grid grid-cols-4 gap-3">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    aria-label={`Select angle ${idx + 1}`}
                    aria-pressed={slideIndex === idx}
                    className={`aspect-[4/3] bg-[#F5F5F5] overflow-hidden border-b-2 transition-colors ${
                      slideIndex === idx
                        ? 'border-black'
                        : 'border-transparent hover:border-neutral-300'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt=""
                      onError={handleProductImageError}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT PURCHASE COLUMN */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            {/* Title, Heart, Subtitle & Compare-at / Sale Price */}
            <div className="space-y-1.5 border-b border-neutral-200 pb-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h1 className="text-[22px] sm:text-3xl font-bold tracking-tight text-black leading-tight">
                    {product.name}
                  </h1>
                  <p className="text-sm text-neutral-600 mt-0.5">
                    {product.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label={`${isWishlisted ? 'Remove from' : 'Add to'} wishlist`}
                  aria-pressed={isWishlisted}
                  className="w-10 h-10 -mr-1 inline-flex items-center justify-center text-black hover:text-neutral-600 transition-colors shrink-0"
                >
                  <Heart
                    className={`w-5 h-5 ${isWishlisted ? 'fill-black text-black' : ''}`}
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                </button>
              </div>

              <div className="flex items-baseline gap-2.5 pt-1 tabular-nums">
                {hasSale && (
                  <span className="text-base sm:text-lg text-neutral-600 line-through">
                    {formatCurrency(product.compareAtPrice!)}
                  </span>
                )}
                <span className="text-lg sm:text-xl font-bold text-black">
                  {formatCurrency(product.price)}
                </span>
              </div>
            </div>

            {/* Color Swatches matching Nubikk PDP */}
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-neutral-600">
                Color:{' '}
                <span className="font-semibold text-black">{product.colorway}</span>
              </p>
              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
                <span
                  aria-current="true"
                  className="w-16 h-[72px] bg-[#F5F5F5] border-b-2 border-black overflow-hidden inline-flex items-center justify-center shrink-0"
                >
                  <img
                    src={product.image}
                    alt={product.colorway}
                    onError={handleProductImageError}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                </span>
                {swatchSiblings.map((sibling) => (
                  <button
                    key={sibling.id}
                    type="button"
                    onClick={() => onSelectProduct(sibling)}
                    title={`${sibling.name} (${sibling.colorway})`}
                    aria-label={`Switch to ${sibling.name}`}
                    className="w-16 h-[72px] bg-[#F5F5F5] border-b-2 border-transparent hover:border-neutral-400 overflow-hidden inline-flex items-center justify-center transition-colors shrink-0"
                  >
                    <img
                      src={sibling.image}
                      alt={sibling.name}
                      onError={handleProductImageError}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* EU Size Selector — Nubikk 4-col rounded-2xl tiles on mobile with diagonal slash on out-of-stock */}
            <div id="pdp-size-picker" className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-neutral-700">
                  {selectedSize ? (
                    <>
                      Selected size:{' '}
                      <strong className="text-black tabular-nums">
                        EU {selectedSize}
                      </strong>
                    </>
                  ) : (
                    'Select size'
                  )}
                </span>
                <button
                  type="button"
                  onClick={onGoSupport}
                  className="text-xs font-medium text-black underline underline-offset-4 hover:text-neutral-600"
                >
                  Size Guide
                </button>
              </div>

              <div
                role="group"
                aria-label="Choose EU size"
                className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-4 gap-2.5"
              >
                {displaySizes.map((size) => {
                  const available = product.sizes.includes(size);
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={!available}
                      onClick={() => {
                        onSelectSize(size);
                        setSizeError(false);
                      }}
                      data-testid={`pdp-size-${size}`}
                      aria-pressed={active}
                      aria-label={`Select EU ${size}${available ? '' : ' (out of stock)'}`}
                      className={`relative h-[54px] rounded-2xl text-sm font-medium tabular-nums border transition-all overflow-hidden ${
                        !available
                          ? 'bg-neutral-50 text-neutral-400 border-neutral-200 cursor-not-allowed'
                          : active
                            ? 'bg-black text-white border-black shadow-sm'
                            : 'bg-white text-black border-neutral-300 hover:border-black'
                      }`}
                    >
                      {!available && (
                        <>
                          <svg
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                            className="absolute inset-0 w-full h-full pointer-events-none"
                          >
                            <line
                              x1="6"
                              y1="94"
                              x2="94"
                              y2="6"
                              stroke="#D4D4D4"
                              strokeWidth="1.5"
                            />
                          </svg>
                          <Bell
                            className="w-3 h-3 text-neutral-400 absolute top-1.5 right-2 pointer-events-none"
                            aria-hidden="true"
                          />
                        </>
                      )}
                      <span className="relative z-10">{size}</span>
                    </button>
                  );
                })}
              </div>

              {sizeError && (
                <p
                  role="alert"
                  className="text-xs font-bold text-black bg-[#F5F5F5] border border-black px-3 py-2"
                >
                  Please choose an available EU size above before adding to bag.
                </p>
              )}
            </div>

            {/* Desktop Add to Bag Pill CTA */}
            <button
              type="button"
              onClick={handleDesktopSubmit}
              className="hidden lg:inline-flex w-full min-h-[52px] rounded-full bg-[#1C1C1C] text-white text-xs font-bold uppercase tracking-[0.16em] items-center justify-center gap-2.5 hover:bg-black transition-colors tabular-nums"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>
                {selectedSize
                  ? `Add EU ${selectedSize} to Bag — ${formatCurrency(product.price)}`
                  : 'Choose a Size'}
              </span>
            </button>

            {/* 3 Checkmark Guarantees */}
            <ul className="space-y-2.5 text-xs sm:text-sm text-neutral-700 pt-1">
              <li className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-black text-white inline-flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" aria-hidden="true" />
                </span>
                <span>Ordered before 23:59, dispatched same day</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-black text-white inline-flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" aria-hidden="true" />
                </span>
                <span>Complimentary express shipping on orders over RWF 375,000</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-black text-white inline-flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" aria-hidden="true" />
                </span>
                <span>
                  Personal fit advice via{' '}
                  <a
                    href={STORE_CONTACT.phoneHref}
                    className="font-bold text-black underline whitespace-nowrap"
                  >
                    {STORE_CONTACT.phone}
                  </a>
                </span>
              </li>
            </ul>

            {/* Animated Accordions matching Nubikk Jase Morris */}
            <div className="divide-y divide-neutral-200 border-y border-neutral-200">
              {(
                [
                  {
                    id: 'note',
                    title: "Designer's Note",
                    content: (
                      <div className="space-y-2.5 text-sm text-neutral-700 leading-relaxed">
                        <p>{product.description}</p>
                        <ul className="list-disc pl-4 space-y-1 text-xs text-neutral-700">
                          <li>{product.material}</li>
                          <li>{product.sole}</li>
                          <li>Removable memory-foam leather footbed</li>
                        </ul>
                        <p className="text-xs text-neutral-500 pt-1">
                          Product code: {product.sku}
                        </p>
                      </div>
                    ),
                  },
                  {
                    id: 'specs',
                    title: 'Specifications',
                    content: (
                      <dl className="space-y-2 text-sm">
                        <div className="flex justify-between gap-4">
                          <dt className="text-neutral-500">Upper</dt>
                          <dd className="font-semibold text-black text-right">
                            {product.material}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-neutral-500">Outsole</dt>
                          <dd className="font-semibold text-black text-right">
                            {product.sole}
                          </dd>
                        </div>
                        {product.heelHeight && (
                          <div className="flex justify-between gap-4">
                            <dt className="text-neutral-500">Heel height</dt>
                            <dd className="font-semibold text-black text-right tabular-nums">
                              {product.heelHeight}
                            </dd>
                          </div>
                        )}
                        {product.soleThickness && (
                          <div className="flex justify-between gap-4">
                            <dt className="text-neutral-500">Sole thickness</dt>
                            <dd className="font-semibold text-black text-right tabular-nums">
                              {product.soleThickness}
                            </dd>
                          </div>
                        )}
                        <div className="flex justify-between gap-4">
                          <dt className="text-neutral-500">Removable insole</dt>
                          <dd className="font-semibold text-black text-right">
                            Yes
                          </dd>
                        </div>
                      </dl>
                    ),
                  },
                  {
                    id: 'fit',
                    title: 'Size & Fit',
                    content: (
                      <div className="space-y-2 text-sm text-neutral-700">
                        <p>{product.fitNote}</p>
                        <button
                          type="button"
                          onClick={onGoSupport}
                          className="text-xs font-bold uppercase tracking-wider text-black underline underline-offset-4"
                        >
                          View EU 36–46 Conversion Table
                        </button>
                      </div>
                    ),
                  },
                  {
                    id: 'delivery',
                    title: 'Delivery & Returns',
                    content: (
                      <p className="text-sm text-neutral-700 leading-relaxed">
                        Complimentary shipping over RWF 375,000 (RWF 15,000 standard flat rate). Easy 30-day size exchanges. Contact us at{' '}
                        <a
                          href={STORE_CONTACT.phoneHref}
                          className="font-bold text-black underline whitespace-nowrap"
                        >
                          {STORE_CONTACT.phone}
                        </a>{' '}
                        for courier dispatch updates.
                      </p>
                    ),
                  },
                ] as { id: AccordionKey; title: string; content: React.ReactNode }[]
              ).map((item) => {
                const isOpen = openSection === item.id;
                return (
                  <div key={item.id} className="py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleAccordion(item.id)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between text-left text-sm font-bold text-black py-1"
                    >
                      <span>{item.title}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: 'easeOut' }}
                          className="overflow-hidden"
                        >
                          <div className="pt-3 pb-1">{item.content}</div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* MAKE YOUR LOOK COMPLETE — Matching User Screenshot (Nova Socks 2-Pack €25 + James Belt €80 €59) */}
      <section
        aria-labelledby="complete-look-heading"
        className="border-t border-neutral-200 bg-white py-10 sm:py-14"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
          <h2
            id="complete-look-heading"
            className="text-xl sm:text-2xl font-bold uppercase tracking-[0.06em] text-black text-center mb-6 sm:mb-8"
          >
            Make Your Look Complete
          </h2>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {completeLookItems.map((item) => {
              const itemSale =
                typeof item.compareAtPrice === 'number' &&
                item.compareAtPrice > item.price;
              return (
                <article
                  key={item.id}
                  className="group bg-white flex flex-col justify-between"
                >
                  <div className="relative aspect-[4/4.3] bg-[#F5F5F5] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(item)}
                      aria-label={`View ${item.name}`}
                      className="w-full h-full block"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        onError={handleProductImageError}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onAddToBag(item, item.sizes[0] ?? 42)}
                      aria-label={`Quick add ${item.name}`}
                      className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-white text-black border border-neutral-200 shadow-sm inline-flex items-center justify-center hover:bg-black hover:text-white transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="pt-2.5 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(item)}
                      className="text-left block w-full"
                    >
                      <h3 className="text-sm font-medium text-neutral-800 hover:underline truncate">
                        {item.name}
                      </h3>
                    </button>
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs sm:text-sm tabular-nums">
                      {itemSale && (
                        <span className="text-neutral-600 line-through">
                          {formatCurrency(item.compareAtPrice!)}
                        </span>
                      )}
                      <span className="font-semibold text-black">
                        {formatCurrency(item.price)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Explore More Category Strip */}
      <div className="border-t border-neutral-200 pt-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-6">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-black">
            Explore more
          </h2>
        </div>
        <CategoryShowcase onSelectCategory={onSelectCategory} />
      </div>

      {/* Mobile PDP Quick-Size Picker Sheet triggered from floating [ MENU ] [ CHOOSE A SIZE ] */}
      <AnimatePresence>
        {isSizeSheetOpen && (
          <div
            className="fixed inset-0 z-[80] lg:hidden flex flex-col justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={`Choose EU size for ${product.name}`}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
              onClick={onCloseSizeSheet}
              aria-hidden="true"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 360 }}
              className="relative z-10 bg-white rounded-t-3xl px-5 pt-5 pb-8 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-500">
                    Choose Size — {product.name}
                  </p>
                  <p className="text-sm font-bold text-black tabular-nums mt-0.5">
                    {formatCurrency(product.price)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onCloseSizeSheet();
                      onGoSupport();
                    }}
                    className="text-xs font-medium underline underline-offset-4 text-black"
                  >
                    Size Guide
                  </button>
                  <button
                    type="button"
                    onClick={onCloseSizeSheet}
                    aria-label="Close size picker"
                    className="w-9 h-9 rounded-full bg-[#F5F5F5] inline-flex items-center justify-center text-black"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {displaySizes.map((size) => {
                  const available = product.sizes.includes(size);
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={!available}
                      onClick={() => {
                        onSelectSize(size);
                        onCloseSizeSheet();
                        onAddToBag(product, size);
                      }}
                      className={`relative h-[54px] rounded-2xl text-sm font-medium tabular-nums border overflow-hidden transition-colors ${
                        !available
                          ? 'bg-neutral-50 text-neutral-400 border-neutral-200 cursor-not-allowed'
                          : active
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-black border-neutral-300 hover:bg-black hover:text-white hover:border-black'
                      }`}
                    >
                      {!available && (
                        <svg
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full pointer-events-none"
                        >
                          <line
                            x1="6"
                            y1="94"
                            x2="94"
                            y2="6"
                            stroke="#D4D4D4"
                            strokeWidth="1.5"
                          />
                        </svg>
                      )}
                      <span className="relative z-10">{size}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Circular ↑ Scroll-to-Top Floating Button matching user screenshot */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.16 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Scroll back to top"
            className="fixed bottom-[76px] right-4 lg:bottom-20 lg:right-5 z-[65] w-10 h-10 rounded-full bg-[#1C1C1C] text-white shadow-lg inline-flex items-center justify-center hover:bg-black transition-colors"
          >
            <ArrowUp className="w-4 h-4" aria-hidden="true" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
