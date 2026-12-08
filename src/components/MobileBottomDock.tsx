import { Home, MessageCircle, Search, ShoppingBag } from 'lucide-react';
import { PageRoute } from '../types/shop';
import { useTranslation } from '../utils/i18nContext';
import { formatCurrency } from '../utils/shopLogic';

interface MobileBottomDockProps {
  currentPage: PageRoute;
  isMenuOpen: boolean;
  cartCount: number;
  selectedPdpSize: number | null;
  selectedPdpPrice?: number;
  onGoHome: () => void;
  onOpenSearch: () => void;
  onToggleMenu: () => void;
  onOpenSupport: () => void;
  onOpenCart: () => void;
  onPdpChooseSizeOrAdd?: () => void;
}

export function MobileBottomDock({
  currentPage,
  isMenuOpen,
  cartCount,
  selectedPdpSize,
  selectedPdpPrice,
  onGoHome,
  onOpenSearch,
  onToggleMenu,
  onOpenSupport,
  onOpenCart,
  onPdpChooseSizeOrAdd,
}: MobileBottomDockProps) {
  const { t } = useTranslation();

  if (currentPage === 'admin') {
    return null;
  }

  // Nubikk-exact Mobile Product Detail floating dual-pill bar: [ MENU ] [ CHOOSE A SIZE ]
  if (currentPage === 'product' && !isMenuOpen && onPdpChooseSizeOrAdd) {
    return (
      <nav
        aria-label="Product quick actions"
        className="fixed bottom-4 inset-x-4 z-[70] lg:hidden flex items-center gap-3"
      >
        <button
          type="button"
          onClick={onToggleMenu}
          aria-expanded={isMenuOpen}
          aria-label="Open mobile menu"
          className="h-12 px-7 rounded-full border border-neutral-400 bg-white/95 backdrop-blur-sm text-xs font-medium uppercase tracking-[0.16em] text-black shadow-md hover:border-black transition-colors shrink-0"
        >
          {t('mobile.menu')}
        </button>

        <button
          type="button"
          onClick={onPdpChooseSizeOrAdd}
          data-testid="mobile-pdp-choose-size"
          className="flex-1 h-12 px-5 rounded-full bg-[#1C1C1C] text-white text-xs font-semibold uppercase tracking-[0.16em] shadow-lg inline-flex items-center justify-center gap-2.5 hover:bg-black transition-colors tabular-nums"
        >
          <ShoppingBag className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
          <span>
            {selectedPdpSize && selectedPdpPrice
              ? `EU ${selectedPdpSize} — ${formatCurrency(selectedPdpPrice)}`
              : t('mobile.chooseSize')}
          </span>
        </button>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-4 inset-x-4 z-[70] lg:hidden bg-white border border-neutral-200/90 shadow-[0_8px_28px_rgba(0,0,0,0.12)] h-14 grid grid-cols-5 items-center"
    >
      <button
        type="button"
        onClick={onGoHome}
        aria-label="Home"
        aria-current={currentPage === 'home' && !isMenuOpen ? 'page' : undefined}
        className={`h-full inline-flex items-center justify-center transition-colors ${
          currentPage === 'home' && !isMenuOpen
            ? 'text-black'
            : 'text-neutral-500 hover:text-black'
        }`}
      >
        <Home className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onOpenSearch}
        aria-label="Search footwear"
        className="h-full inline-flex items-center justify-center text-neutral-700 hover:text-black transition-colors"
      >
        <Search className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onToggleMenu}
        aria-expanded={isMenuOpen}
        aria-label={isMenuOpen ? 'Close mobile menu' : 'Open mobile menu'}
        className="h-full inline-flex items-center justify-center text-[11px] font-semibold uppercase tracking-[0.18em] text-black hover:bg-neutral-50 transition-colors"
      >
        {isMenuOpen ? t('mobile.close') : t('mobile.menu')}
      </button>

      <button
        type="button"
        onClick={onOpenSupport}
        aria-label="EU Size Guide & Client Concierge"
        aria-current={currentPage === 'support' && !isMenuOpen ? 'page' : undefined}
        className={`h-full inline-flex items-center justify-center transition-colors ${
          currentPage === 'support' && !isMenuOpen
            ? 'text-black'
            : 'text-neutral-700 hover:text-black'
        }`}
      >
        <MessageCircle className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onOpenCart}
        aria-label={`Open shopping bag (${cartCount})`}
        className="relative h-full inline-flex items-center justify-center text-black hover:bg-neutral-50 transition-colors"
      >
        <ShoppingBag className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />
        {cartCount > 0 && (
          <span className="absolute top-2.5 right-3.5 min-w-[16px] h-4 px-1 bg-black text-white text-[10px] font-bold tabular-nums inline-flex items-center justify-center">
            {cartCount}
          </span>
        )}
      </button>
    </nav>
  );
}
