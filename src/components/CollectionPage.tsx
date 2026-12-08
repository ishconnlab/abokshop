import { Search, SlidersHorizontal, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { EU_SIZES, STORE_CONTACT } from '../data/catalog';
import {
  CategoryFilter,
  FilterState,
  GenderFilter,
  Product,
  SortOption,
} from '../types/shop';
import { TranslationKey } from '../utils/i18n';
import { useTranslation } from '../utils/i18nContext';
import { ProductCard } from './ProductCard';

interface CollectionPageProps {
  products: Product[];
  totalCount: number;
  filters: FilterState;
  wishlistIds: string[];
  showSearchHighlight: boolean;
  onToggleWishlist: (productId: string) => void;
  onUpdateFilters: (partial: Partial<FilterState>) => void;
  onToggleSize: (size: number) => void;
  onResetFilters: () => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size: number) => void;
  onGoSupport: () => void;
}

const STYLE_CHIPS: {
  key: TranslationKey;
  category: CategoryFilter;
}[] = [
  { key: 'collection.allStyles', category: 'all' },
  { key: 'collection.sneakers', category: 'sneakers' },
  { key: 'collection.boots', category: 'boots' },
  { key: 'collection.loafers', category: 'loafers' },
  { key: 'collection.accessories', category: 'accessories' },
];

export function CollectionPage({
  products,
  totalCount,
  filters,
  wishlistIds,
  showSearchHighlight,
  onToggleWishlist,
  onUpdateFilters,
  onToggleSize,
  onResetFilters,
  onSelectProduct,
  onQuickAdd,
  onGoSupport,
}: CollectionPageProps) {
  const { t } = useTranslation();
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const hasActiveFilters =
    filters.gender !== 'all' ||
    filters.category !== 'all' ||
    filters.sizes.length > 0 ||
    filters.search.trim().length > 0 ||
    filters.sort !== 'featured';

  const leftHeading =
    filters.gender === 'women'
      ? t('collection.women')
      : filters.gender === 'men'
        ? t('collection.men')
        : t('collection.all');

  const rightHeading =
    filters.category === 'sneakers'
      ? t('collection.sneakers')
      : filters.category === 'boots'
        ? t('collection.boots')
        : filters.category === 'loafers'
          ? t('collection.loafers')
          : filters.category === 'accessories'
            ? t('collection.accessories')
            : t('collection.shoes');

  const activeFilterCount =
    (filters.gender !== 'all' ? 1 : 0) +
    (filters.category !== 'all' ? 1 : 0) +
    filters.sizes.length +
    (filters.search.trim() ? 1 : 0);

  return (
    <section
      aria-labelledby="collection-page-heading"
      className="pt-5 pb-24 sm:py-12 bg-white min-h-[70vh]"
    >
      <div className="max-w-[1440px] mx-auto px-3.5 sm:px-6 space-y-4 sm:space-y-6">
        {/* Nubikk-exact Uppercase Title: Unified MEN SNEAKERS on mobile, full editorial header on desktop */}
        <div className="flex items-baseline justify-start sm:justify-between gap-2.5 sm:gap-4 border-b border-neutral-200 pb-3 sm:pb-4">
          <h1
            id="collection-page-heading"
            className="text-2xl sm:text-4xl font-bold uppercase tracking-[0.04em] text-black"
          >
            {leftHeading} <span className="sm:hidden">{rightHeading}</span>
          </h1>
          <span className="hidden sm:inline text-2xl sm:text-4xl font-bold uppercase tracking-[0.06em] text-black">
            {rightHeading}
          </span>
        </div>

        {/* Horizontal Scrollable Pill Chips Row matching nubikk-plp-mobile.png */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
          {(['all', 'women', 'men'] as GenderFilter[]).map((g) => {
            const active = filters.gender === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => onUpdateFilters({ gender: g })}
                aria-pressed={active}
                className={`px-4 sm:px-5 py-2 min-h-[38px] sm:min-h-[42px] rounded-full text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-black text-white'
                    : 'bg-[#F5F5F5] text-black hover:bg-neutral-200'
                }`}
              >
                {g === 'all'
                  ? t('collection.all')
                  : g === 'women'
                    ? t('collection.women')
                    : t('collection.men')}
              </button>
            );
          })}

          <span className="h-4 w-px bg-neutral-300 shrink-0 mx-0.5" aria-hidden="true" />

          {STYLE_CHIPS.map((chip) => {
            const active = filters.category === chip.category;
            return (
              <button
                key={chip.category}
                type="button"
                onClick={() => onUpdateFilters({ category: chip.category })}
                aria-pressed={active}
                className={`px-4 sm:px-5 py-2 min-h-[38px] sm:min-h-[42px] rounded-full text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-black text-white'
                    : 'bg-[#F5F5F5] text-black hover:bg-neutral-200'
                }`}
              >
                {t(chip.key)}
              </button>
            );
          })}
        </div>

        {/* Slim Always-Accessible Single-Row EU Size Filter Bar (36–46) */}
        <div
          role="group"
          aria-label="Quick filter by EU size"
          className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5 no-scrollbar"
        >
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-500 whitespace-nowrap shrink-0 pr-1">
            {t('collection.euSize')}
          </span>
          <button
            type="button"
            onClick={() => onUpdateFilters({ sizes: [] })}
            aria-pressed={filters.sizes.length === 0}
            className={`px-3 h-8 sm:h-9 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
              filters.sizes.length === 0
                ? 'bg-black text-white border-black'
                : 'bg-white text-black border-neutral-300 hover:border-black'
            }`}
          >
            {t('collection.all')}
          </button>
          {EU_SIZES.map((size) => {
            const active = filters.sizes.includes(size);
            return (
              <button
                key={size}
                type="button"
                onClick={() => onToggleSize(size)}
                aria-pressed={active}
                aria-label={`Quick filter EU ${size}`}
                className={`min-w-[36px] h-8 sm:h-9 px-2.5 rounded-xl text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-black text-white border-black'
                    : 'bg-white text-black border-neutral-300 hover:border-black'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>

        {/* Count + Rounded Black FILTER Pill Row matching nubikk-plp-mobile.png */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="flex items-center gap-3">
            <span
              className="text-xs font-medium uppercase tracking-[0.14em] text-neutral-700 tabular-nums"
              data-testid="result-count"
            >
              {products.length}{' '}
              {products.length === 1
                ? t('collection.resultSingular')
                : t('collection.resultPlural')}
              {products.length !== totalCount
                ? ` ${t('collection.of')} ${totalCount}`
                : ''}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-xs font-bold uppercase tracking-wider text-black underline underline-offset-4 hover:text-neutral-600"
              >
                {t('collection.reset')}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <select
              id="catalog-sort"
              aria-label="Sort footwear"
              value={filters.sort}
              onChange={(e) =>
                onUpdateFilters({ sort: e.target.value as SortOption })
              }
              className="min-h-[38px] sm:min-h-[42px] px-3 sm:px-4 rounded-full border border-neutral-300 bg-white text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-black focus:outline-none focus:border-black"
            >
              <option value="featured">{t('collection.sortFeatured')}</option>
              <option value="price-asc">{t('collection.sortPriceLow')}</option>
              <option value="price-desc">{t('collection.sortPriceHigh')}</option>
            </select>

            <button
              type="button"
              onClick={() => setFilterDrawerOpen((prev) => !prev)}
              aria-expanded={filterDrawerOpen}
              className="inline-flex items-center gap-2 min-h-[38px] sm:min-h-[42px] px-4 sm:px-5 rounded-full bg-[#1C1C1C] text-white text-xs font-semibold uppercase tracking-[0.14em] hover:bg-black transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {t('collection.filter')}
                {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </span>
            </button>
          </div>
        </div>

        {/* Expandable EU Size Filter & Search Panel with smooth Nubikk motion */}
        <AnimatePresence initial={false}>
          {filterDrawerOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="bg-[#F5F5F5] border border-neutral-200 p-4 sm:p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="text-xs font-bold uppercase tracking-[0.16em] text-black whitespace-nowrap">
                      {t('collection.filterEuRange')}
                    </span>
                    <button
                      type="button"
                      onClick={onGoSupport}
                      className="text-xs font-semibold text-neutral-600 underline underline-offset-4 hover:text-black whitespace-nowrap"
                    >
                      {t('collection.euSizeGuide')}
                    </button>
                    {filters.sizes.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onUpdateFilters({ sizes: [] })}
                        className="text-xs font-bold uppercase tracking-wider text-black underline underline-offset-4 whitespace-nowrap"
                      >
                        {t('collection.clear')} ({filters.sizes.length})
                      </button>
                    )}
                  </div>

                  <div
                    className={`relative w-full md:w-72 ${
                      showSearchHighlight ? 'ring-2 ring-black' : ''
                    }`}
                  >
                    <Search
                      className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <label htmlFor="catalog-search" className="sr-only">
                      {t('collection.searchPlaceholder')}
                    </label>
                    <input
                      id="catalog-search"
                      type="search"
                      value={filters.search}
                      onChange={(e) => onUpdateFilters({ search: e.target.value })}
                      placeholder={t('collection.searchPlaceholder')}
                      className="w-full min-h-[42px] pl-9 pr-8 border border-neutral-300 bg-white text-sm text-black placeholder:text-neutral-500 focus:outline-none focus:border-black"
                    />
                    {filters.search.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onUpdateFilters({ search: '' })}
                        aria-label="Clear search query"
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center text-neutral-500 hover:text-black"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <div
                  role="group"
                  aria-label="Filter footwear by EU size"
                  className="grid grid-cols-4 sm:flex sm:flex-wrap gap-2"
                >
                  {EU_SIZES.map((size) => {
                    const selected = filters.sizes.includes(size);
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => onToggleSize(size)}
                        aria-pressed={selected}
                        aria-label={`EU Size ${size}`}
                        className={`min-w-[46px] min-h-[44px] px-3 rounded-2xl text-sm font-medium tabular-nums border transition-colors ${
                          selected
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-black border-neutral-300 hover:border-black'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Product Grid: 2-Col Tight Nubikk Mobile Grid, 4-Col Desktop */}
        {products.length === 0 ? (
          <div className="border border-neutral-200 bg-[#F5F5F5] py-16 px-6 text-center space-y-4">
            <p className="text-xl font-bold text-black">
              {t('collection.emptyTitle')}
            </p>
            <p className="text-sm text-neutral-600 max-w-md mx-auto">
              {t('collection.emptyBody')}{' '}
              <a
                href={STORE_CONTACT.phoneHref}
                className="font-bold text-black underline whitespace-nowrap"
              >
                {STORE_CONTACT.phone}
              </a>
              .
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center justify-center rounded-full bg-black text-white px-7 py-3 min-h-[44px] text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors"
            >
              {t('collection.resetAll')}
            </button>
          </div>
        ) : (
          <div
            data-testid="product-grid"
            className="grid grid-cols-2 lg:grid-cols-4 gap-x-2.5 gap-y-7 sm:gap-x-5 sm:gap-y-10"
          >
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlistIds.includes(product.id)}
                preferredSize={filters.sizes.find((s) =>
                  product.sizes.includes(s)
                )}
                onToggleWishlist={onToggleWishlist}
                onSelectProduct={onSelectProduct}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
