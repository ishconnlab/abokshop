import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { CartItem } from '../types/shop';
import {
  calculateCartTotals,
  FREE_SHIPPING_THRESHOLD,
  formatCurrency,
  handleProductImageError,
  PROMO_CODE,
} from '../utils/shopLogic';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  promoCode: string;
  onApplyPromoCode: (code: string) => void;
  onUpdateQuantity: (productId: string, size: number, nextQuantity: number) => void;
  onClose: () => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  promoCode,
  onApplyPromoCode,
  onUpdateQuantity,
  onClose,
  onProceedToCheckout,
}: CartDrawerProps) {
  const [codeInput, setCodeInput] = useState(promoCode);
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const totals = calculateCartTotals(items, promoCode);
  const progressPercent = Math.min(
    100,
    Math.round(((FREE_SHIPPING_THRESHOLD - totals.freeShippingRemaining) / FREE_SHIPPING_THRESHOLD) * 100)
  );

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned) {
      onApplyPromoCode('');
      setPromoFeedback(null);
      return;
    }
    if (cleaned === PROMO_CODE) {
      onApplyPromoCode(cleaned);
      setPromoFeedback('10% privilege discount applied (ABOKI10).');
    } else {
      onApplyPromoCode('');
      setPromoFeedback(`Code "${cleaned}" not recognized. Try ${PROMO_CODE}.`);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[80] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md bg-white text-black h-full flex flex-col border-l border-neutral-200 shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 h-16 border-b border-neutral-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5" aria-hidden="true" />
                <h2 className="text-lg font-bold tracking-tight tabular-nums">
                  Shopping Bag ({totals.itemCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close shopping bag"
                className="w-11 h-11 -mr-2 inline-flex items-center justify-center hover:bg-neutral-100 transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Free Shipping Bar */}
            {items.length > 0 && (
              <div className="px-6 py-3 bg-[#F5F5F5] border-b border-neutral-200 space-y-2 shrink-0">
                <p className="text-xs font-semibold text-black tabular-nums">
                  {totals.freeShippingRemaining === 0
                    ? 'Complimentary express shipping unlocked.'
                    : `Add ${formatCurrency(totals.freeShippingRemaining)} more for complimentary express shipping.`}
                </p>
                <div className="w-full h-1 bg-neutral-200 overflow-hidden">
                  <div
                    className="h-full bg-black transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            )}

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <ShoppingBag className="w-10 h-10 text-neutral-300" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="text-lg font-bold text-black">
                      Your shopping bag is empty
                    </p>
                    <p className="text-sm text-neutral-600 max-w-xs">
                      Select an EU size from our Monochrome Edit to begin your order.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[44px] px-7 rounded-full bg-black text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors"
                  >
                    Explore Footwear
                  </button>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={`${item.product.id}-${item.size}`}
                    className="flex gap-4 pb-5 border-b border-neutral-200"
                  >
                    <div className="w-24 h-24 bg-[#F5F5F5] shrink-0 overflow-hidden">
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        onError={handleProductImageError}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-black leading-snug">
                            {item.product.name}
                          </h3>
                          <p className="text-xs text-neutral-600 tabular-nums mt-0.5">
                            Size EU {item.size} · {item.product.colorway}
                          </p>
                        </div>
                        <span className="text-sm font-bold text-black tabular-nums shrink-0">
                          {formatCurrency(item.product.price * item.quantity)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-3">
                        <div className="inline-flex items-center border border-neutral-300 rounded-full overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(
                                item.product.id,
                                item.size,
                                item.quantity - 1
                              )
                            }
                            aria-label={`Decrease quantity of ${item.product.name} EU ${item.size}`}
                            className="w-9 h-8 inline-flex items-center justify-center hover:bg-neutral-100 transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="w-8 text-center text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(
                                item.product.id,
                                item.size,
                                item.quantity + 1
                              )
                            }
                            aria-label={`Increase quantity of ${item.product.name} EU ${item.size}`}
                            className="w-9 h-8 inline-flex items-center justify-center hover:bg-neutral-100 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(item.product.id, item.size, 0)
                          }
                          aria-label={`Remove ${item.product.name} EU ${item.size}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-500 hover:text-black min-h-[36px] px-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Totals & Checkout CTA */}
            {items.length > 0 && (
              <div className="border-t border-neutral-200 px-6 py-5 bg-white space-y-4 shrink-0">
                <form onSubmit={handlePromoSubmit} className="space-y-1.5">
                  <label htmlFor="promo-code-input" className="sr-only">
                    Promo code
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="promo-code-input"
                      type="text"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      placeholder="Promo code (e.g. ABOKI10)"
                      className="flex-1 min-h-[42px] px-4 rounded-full border border-neutral-300 text-sm uppercase placeholder:normal-case focus:outline-none focus:border-black"
                    />
                    <button
                      type="submit"
                      className="min-h-[42px] px-5 rounded-full border border-black text-xs font-bold uppercase tracking-wider hover:bg-black hover:text-white transition-colors"
                    >
                      Apply
                    </button>
                  </div>
                  {promoFeedback && (
                    <p className="text-xs text-neutral-700">{promoFeedback}</p>
                  )}
                </form>

                <div className="space-y-1.5 text-sm tabular-nums">
                  <div className="flex justify-between text-neutral-600">
                    <span>Subtotal</span>
                    <span>{formatCurrency(totals.subtotal)}</span>
                  </div>
                  {totals.discount > 0 && (
                    <div className="flex justify-between text-black font-semibold">
                      <span>Privilege Discount (10%)</span>
                      <span>−{formatCurrency(totals.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-neutral-600">
                    <span>Express Shipping</span>
                    <span>
                      {totals.shipping === 0
                        ? 'Complimentary'
                        : formatCurrency(totals.shipping)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-black pt-2 border-t border-neutral-200">
                    <span>Total</span>
                    <span>{formatCurrency(totals.total)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onProceedToCheckout}
                  className="w-full min-h-[50px] rounded-full bg-black text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-neutral-800 transition-colors"
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
