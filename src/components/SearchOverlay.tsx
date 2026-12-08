import { Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { EU_SIZES } from '../data/catalog';
import { Product } from '../types/shop';
import {
  filterAndSortProducts,
  formatCurrency,
  handleProductImageError,
} from '../utils/shopLogic';

interface SearchOverlayProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onSubmitSearch: (query: string) => void;
  onSelectSize: (size: number) => void;
}

const POPULAR_TERMS = ['Sneakers', 'Chelsea', 'Loafer', 'White', 'Noir', 'Men', 'Women'];

export function SearchOverlay({
  isOpen,
  products,
  onClose,
  onSelectProduct,
  onSubmitSearch,
  onSelectSize,
}: SearchOverlayProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const trimmed = query.trim();

  const matches = useMemo(() => {
    if (!trimmed) return products.slice(0, 4);
    return filterAndSortProducts(products, {
      gender: 'all',
      category: 'all',
      sizes: [],
      search: trimmed,
      sort: 'featured',
    });
  }, [products, trimmed]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitSearch(trimmed);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[80] flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="Search footwear"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -24, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 bg-white text-black border-b border-neutral-200 shadow-xl max-h-[92svh] overflow-y-auto"
          >
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
              <form onSubmit={handleSubmit} className="flex items-center gap-2 sm:gap-3">
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="w-4 h-4 sm:w-5 sm:h-5 text-neutral-500 absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <label htmlFor="global-search-input" className="sr-only">
                    Search sneakers, boots, loafers, SKU, or EU size
                  </label>
                  <input
                    id="global-search-input"
                    type="text"
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search sneakers, Chelsea, SKU, or EU 43..."
                    className="w-full min-h-[46px] pl-10 sm:pl-12 pr-10 bg-[#F5F5F5] border border-neutral-300 text-sm sm:text-base text-black placeholder:text-neutral-500 focus:outline-none focus:border-black"
                  />
                  {query.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search query"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-neutral-500 hover:text-black"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="min-h-[46px] px-5 sm:px-6 rounded-full bg-black text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors shrink-0"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close search"
                  className="w-10 h-10 inline-flex items-center justify-center hover:bg-neutral-100 transition-colors shrink-0"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </form>

              {/* Popular Keywords */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 whitespace-nowrap shrink-0">
                  Trending:
                </span>
                {POPULAR_TERMS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                      query.toLowerCase() === term.toLowerCase()
                        ? 'bg-black text-white border-black'
                        : 'bg-[#F5F5F5] text-black border-neutral-200 hover:border-black'
                    }`}
                  >
                    {term}
                  </button>
                ))}
              </div>

              {/* EU 36–46 Quick Filter Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 whitespace-nowrap shrink-0 mr-1">
                  EU Size:
                </span>
                {EU_SIZES.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      onSelectSize(size);
                      onClose();
                    }}
                    className="min-w-[38px] h-8 px-2 rounded-lg border border-neutral-300 text-xs font-semibold tabular-nums hover:bg-black hover:text-white hover:border-black transition-colors shrink-0"
                  >
                    {size}
                  </button>
                ))}
              </div>

              {/* Live Match Count & Results Grid */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.14em] text-neutral-600">
                  <span className="font-bold">
                    {trimmed
                      ? `${matches.length} ${matches.length === 1 ? 'Match' : 'Matches'} for "${trimmed}"`
                      : 'Featured Silhouettes'}
                  </span>
                  {trimmed && (
                    <button
                      type="button"
                      onClick={() => {
                        onSubmitSearch(trimmed);
                        onClose();
                      }}
                      className="font-bold text-black underline underline-offset-4"
                    >
                      View All in Shop
                    </button>
                  )}
                </div>

                {matches.length === 0 ? (
                  <div className="bg-[#F5F5F5] border border-neutral-200 p-6 text-center space-y-3">
                    <p className="text-sm font-bold text-black">
                      No monochrome footwear matched &ldquo;{trimmed}&rdquo;.
                    </p>
                    <p className="text-xs text-neutral-600">
                      Try searching &ldquo;Sneakers&rdquo;, &ldquo;Chelsea&rdquo;, &ldquo;Loafer&rdquo;, or an EU size like &ldquo;43&rdquo;.
                    </p>
                    <div className="flex justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        className="rounded-full border border-black px-5 py-2 text-xs font-bold uppercase tracking-wider text-black hover:bg-black hover:text-white transition-colors"
                      >
                        Reset Query
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSubmitSearch('');
                          onClose();
                        }}
                        className="rounded-full bg-black text-white px-5 py-2 text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors"
                      >
                        Browse Full Collection
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                    {matches.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => {
                          onSelectProduct(product);
                          onClose();
                        }}
                        className="group text-left space-y-1.5 focus-visible:outline-2 focus-visible:outline-black"
                      >
                        <div className="aspect-[4/3] bg-[#F5F5F5] overflow-hidden">
                          <img
                            src={product.image}
                            alt={product.name}
                            onError={handleProductImageError}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 text-xs sm:text-sm">
                          <span className="font-bold text-black truncate">
                            {product.name}
                          </span>
                          <span className="font-semibold text-neutral-700 tabular-nums shrink-0">
                            {formatCurrency(product.price)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
