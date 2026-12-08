import { Heart } from 'lucide-react';
import { Product } from '../types/shop';
import { ProductCard } from './ProductCard';

interface WishlistPageProps {
  products: Product[];
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size: number) => void;
  onExploreCollection: () => void;
}

export function WishlistPage({
  products,
  wishlistIds,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
  onExploreCollection,
}: WishlistPageProps) {
  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <section
      aria-labelledby="wishlist-heading"
      className="pt-8 pb-24 sm:py-14 bg-white min-h-[65vh]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex items-baseline justify-between gap-4 border-b border-neutral-200 pb-4">
          <h1
            id="wishlist-heading"
            className="text-2xl sm:text-4xl font-bold uppercase tracking-[0.06em] text-black"
          >
            Saved Wishlist
          </h1>
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-neutral-600 tabular-nums">
            {savedProducts.length}{' '}
            {savedProducts.length === 1 ? 'Silhouette' : 'Silhouettes'}
          </span>
        </div>

        {savedProducts.length === 0 ? (
          <div className="bg-[#F5F5F5] border border-neutral-200 py-16 px-6 text-center space-y-4">
            <Heart
              className="w-10 h-10 text-neutral-400 mx-auto"
              aria-hidden="true"
            />
            <p className="text-xl font-bold text-black">
              No saved footwear yet
            </p>
            <p className="text-sm text-neutral-600 max-w-md mx-auto">
              Tap the heart icon on any silhouette to save your favorite monochrome styles here.
            </p>
            <button
              type="button"
              onClick={onExploreCollection}
              className="inline-flex items-center justify-center rounded-full bg-black text-white px-7 py-3 min-h-[44px] text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors"
            >
              Explore Collection
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10">
            {savedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={true}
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
