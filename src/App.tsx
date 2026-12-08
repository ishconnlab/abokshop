import { Bell, MessageCircle, X } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { AsSeenOnSection } from './components/CraftSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MobileBottomDock } from './components/MobileBottomDock';
import { DEFAULT_STORE_SETTINGS } from './data/adminSeed';
import { PRODUCTS as DEFAULT_PRODUCTS } from './data/catalog';
import {
  AdminAuthPayload,
  apiAdminDeleteOrder,
  apiAdminMarkWhatsapp,
  apiAdminUpdateOrderStatus,
  apiAdminVerifyOrder,
  apiAttachPaymentProof,
  apiCreateOrder,
  apiCreateProduct,
  apiDeleteProduct,
  apiMarkAllNotificationsRead,
  apiMarkNotificationRead,
  apiResetAdminData,
  apiSendChatMessage,
  apiUpdateProduct,
  apiUpdateSettings,
  apiFetchHealth,
  CustomerAuthPayload,
  fetchBootstrapState,
  getAdminToken,
  getCustomerToken,
  logoutAdminAccount,
  logoutCustomerAccount,
} from './services/apiClient';
import {
  AdminAccount,
  AdminAuthStatus,
  AdminNotification,
  CartItem,
  CategoryFilter,
  ChatMessage,
  CustomerAccount,
  FilterState,
  GenderFilter,
  OrderReceipt,
  OrderStatus,
  PageRoute,
  PaymentProof,
  Product,
  StoreSettings,
} from './types/shop';
import {
  filterMessagesForThread,
  filterNotificationsForAudience,
  filterOrdersForAccount,
  resolveCustomerThreadId,
} from './utils/accountLogic';
import {
  dispatchNativeNotification,
  playSubtleAdminChime,
  RealtimeSocketClient,
  SocketConnectionStatus,
} from './utils/realtimeClient';
import { useTranslation } from './utils/i18nContext';
import {
  addToCart,
  calculateCartTotals,
  filterAndSortProducts,
  updateCartQuantity,
} from './utils/shopLogic';

// Lazy-load non-initial routes & heavy interactive surfaces for optimal first-paint speed
const AdminAuthScreen = lazy(() =>
  import('./components/admin/AdminAuthScreen').then((m) => ({
    default: m.AdminAuthScreen,
  }))
);
const AdminPanelPage = lazy(() =>
  import('./components/AdminPanelPage').then((m) => ({
    default: m.AdminPanelPage,
  }))
);
const CustomerAccountPage = lazy(() =>
  import('./components/CustomerAccountPage').then((m) => ({
    default: m.CustomerAccountPage,
  }))
);
const CollectionPage = lazy(() =>
  import('./components/CollectionPage').then((m) => ({
    default: m.CollectionPage,
  }))
);
const ProductDetailPage = lazy(() =>
  import('./components/ProductDetailPage').then((m) => ({
    default: m.ProductDetailPage,
  }))
);
const SupportSizePage = lazy(() =>
  import('./components/SupportSizePage').then((m) => ({
    default: m.SupportSizePage,
  }))
);
const WishlistPage = lazy(() =>
  import('./components/WishlistPage').then((m) => ({
    default: m.WishlistPage,
  }))
);
const VerifyOrderPage = lazy(() =>
  import('./components/VerifyOrderPage').then((m) => ({
    default: m.VerifyOrderPage,
  }))
);
const NotFoundPage = lazy(() =>
  import('./components/NotFoundPage').then((m) => ({
    default: m.NotFoundPage,
  }))
);
const OfflinePage = lazy(() =>
  import('./components/OfflinePage').then((m) => ({
    default: m.OfflinePage,
  }))
);
const AccountAuthModal = lazy(() =>
  import('./components/AccountAuthModal').then((m) => ({
    default: m.AccountAuthModal,
  }))
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({
    default: m.CartDrawer,
  }))
);
const ChatConciergeDrawer = lazy(() =>
  import('./components/ChatConciergeDrawer').then((m) => ({
    default: m.ChatConciergeDrawer,
  }))
);
const CheckoutModal = lazy(() =>
  import('./components/CheckoutModal').then((m) => ({
    default: m.CheckoutModal,
  }))
);
const MobileNavDrawer = lazy(() =>
  import('./components/MobileNavDrawer').then((m) => ({
    default: m.MobileNavDrawer,
  }))
);
const SearchOverlay = lazy(() =>
  import('./components/SearchOverlay').then((m) => ({
    default: m.SearchOverlay,
  }))
);

const CART_STORAGE_KEY = 'aboki_shop_cart_v3';
const WISHLIST_STORAGE_KEY = 'aboki_shop_wishlist_v3';
const GUEST_THREAD_KEY = 'aboki_guest_chat_id_v1';

function loadOrCreateGuestThreadId(): string {
  if (typeof window === 'undefined') return 'guest-ssr';
  try {
    const existing = window.localStorage.getItem(GUEST_THREAD_KEY);
    if (existing && existing.trim().length >= 8) {
      return existing.trim();
    }
    const next = `guest-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 7)}`;
    window.localStorage.setItem(GUEST_THREAD_KEY, next);
    return next;
  } catch {
    return `guest-${Date.now().toString(36)}`;
  }
}

const DEFAULT_FILTERS: FilterState = {
  gender: 'all',
  category: 'all',
  sizes: [],
  search: '',
  sort: 'featured',
};

function loadInitialCart(catalogProducts: Product[]): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as {
      productId: string;
      size: number;
      quantity: number;
    }[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((entry) => {
        const product = catalogProducts.find((p) => p.id === entry.productId);
        if (!product || !product.sizes.includes(entry.size) || entry.quantity <= 0) {
          return null;
        }
        return { product, size: entry.size, quantity: entry.quantity };
      })
      .filter((item): item is CartItem => item !== null);
  } catch {
    return [];
  }
}

function loadInitialWishlist(catalogProducts: Product[]): string[] {
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed)
      ? parsed.filter((id) => catalogProducts.some((p) => p.id === id))
      : [];
  } catch {
    return [];
  }
}

function getInitialRouteFromHash(): PageRoute {
  if (typeof window === 'undefined') return 'home';
  const pathname = window.location.pathname || '/';
  if (pathname !== '/' && pathname !== '/index.html') {
    return 'not_found';
  }
  const hash = window.location.hash;
  if (hash.startsWith('#/product/')) {
    const slug = hash.replace('#/product/', '');
    return DEFAULT_PRODUCTS.some((p) => p.id === slug) ? 'product' : 'not_found';
  }
  if (hash.startsWith('#/verify/')) return 'verify';
  if (hash === '#/account') return 'account';
  if (hash === '#/admin') return 'admin';
  if (hash === '#/shop') return 'collection';
  if (hash === '#/size-guide') return 'support';
  if (hash === '#/wishlist') return 'wishlist';
  if (hash === '' || hash === '#' || hash === '#/' || hash === '#craft') {
    return 'home';
  }
  return 'not_found';
}

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[60vh] flex items-center justify-center bg-white text-xs font-semibold uppercase tracking-[0.16em] text-neutral-700"
    >
      Loading view...
    </div>
  );
}

export default function App() {
  const { t } = useTranslation();
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [orders, setOrders] = useState<OrderReceipt[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(
    DEFAULT_STORE_SETTINGS
  );
  const [adminAuthStatus, setAdminAuthStatus] = useState<AdminAuthStatus>({
    adminCount: 0,
    registrationEnabled: true,
  });
  const [currentAdmin, setCurrentAdmin] = useState<AdminAccount | null>(null);
  const [currentAccount, setCurrentAccount] = useState<CustomerAccount | null>(
    null
  );
  const [guestThreadId] = useState<string>(loadOrCreateGuestThreadId);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [latestToastNotification, setLatestToastNotification] =
    useState<AdminNotification | null>(null);
  const [socketStatus, setSocketStatus] =
    useState<SocketConnectionStatus>('connecting');

  const activeCustomerThreadId = useMemo(
    () => resolveCustomerThreadId(currentAccount, guestThreadId),
    [currentAccount, guestThreadId]
  );

  const [currentPage, setCurrentPage] = useState<PageRoute>(
    getInitialRouteFromHash
  );
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(() => {
    if (typeof window === 'undefined') return null;
    const hash = window.location.hash;
    if (!hash.startsWith('#/product/')) return null;
    const slug = hash.replace('#/product/', '');
    return DEFAULT_PRODUCTS.find((p) => p.id === slug) || null;
  });
  const [verifyQueryCode, setVerifyQueryCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const hash = window.location.hash;
    if (!hash.startsWith('#/verify/')) return '';
    return decodeURIComponent(hash.replace('#/verify/', ''));
  });
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [cart, setCart] = useState<CartItem[]>(() =>
    loadInitialCart(DEFAULT_PRODUCTS)
  );
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    loadInitialWishlist(DEFAULT_PRODUCTS)
  );
  const [promoCode, setPromoCode] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountModalReason, setAccountModalReason] = useState<
    'checkout' | 'signin'
  >('signin');
  const [pendingCheckoutAfterAuth, setPendingCheckoutAfterAuth] =
    useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isTopBarOutOfView, setIsTopBarOutOfView] = useState(false);
  const [lastOrder, setLastOrder] = useState<OrderReceipt | null>(null);
  const [selectedPdpSize, setSelectedPdpSize] = useState<number | null>(null);
  const [isPdpSizeSheetOpen, setIsPdpSizeSheetOpen] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isOfflinePreview, setIsOfflinePreview] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('offline') === '1';
  });

  const socketRef = useRef<RealtimeSocketClient | null>(null);
  const currentPageRef = useRef<PageRoute>(currentPage);
  const currentAccountRef = useRef<CustomerAccount | null>(currentAccount);
  const activeCustomerThreadIdRef = useRef<string>(activeCustomerThreadId);
  const ordersRef = useRef<OrderReceipt[]>(orders);
  const sessionCreatedOrdersRef = useRef<string[]>([]);
  const productsRef = useRef<Product[]>(products);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    currentAccountRef.current = currentAccount;
  }, [currentAccount]);

  useEffect(() => {
    activeCustomerThreadIdRef.current = activeCustomerThreadId;
  }, [activeCustomerThreadId]);

  useEffect(() => {
    ordersRef.current = orders;
    productsRef.current = products;
  }, [orders, products]);

  // Network online / offline detection
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setIsOfflinePreview(false);
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initial public catalog + settings bootstrap from backend REST API
  useEffect(() => {
    fetchBootstrapState(guestThreadId)
      .then((boot) => {
        if (Array.isArray(boot.products) && boot.products.length > 0) {
          setProducts(boot.products);
        }
        if (boot.settings) setStoreSettings(boot.settings);
        if (boot.adminAuthStatus) setAdminAuthStatus(boot.adminAuthStatus);
        if (Array.isArray(boot.orders)) setOrders(boot.orders);
        if (Array.isArray(boot.chatMessages)) setChatMessages(boot.chatMessages);
        if (Array.isArray(boot.notifications)) {
          setNotifications(boot.notifications);
        }
      })
      .catch(() => {
        // Fallback smoothly to catalog defaults while server initializes
      });
  }, [guestThreadId]);

  const sendSocketAuthHandshake = () => {
    socketRef.current?.send('ws:auth', {
      adminToken: getAdminToken(),
      customerToken: getCustomerToken(),
      guestThreadId,
    });
  };

  // Real-time scoped WebSocket synchronization
  useEffect(() => {
    const client = new RealtimeSocketClient(
      (msg) => {
        if (
          (msg.type === 'sync:public' || msg.type === 'sync:init') &&
          msg.payload &&
          typeof msg.payload === 'object'
        ) {
          const p = msg.payload as {
            orders?: OrderReceipt[];
            chatMessages?: ChatMessage[];
            notifications?: AdminNotification[];
            products?: Product[];
            settings?: StoreSettings;
            adminAuthStatus?: AdminAuthStatus;
          };
          if (Array.isArray(p.products) && p.products.length > 0) {
            setProducts(p.products);
          }
          if (p.settings) setStoreSettings(p.settings);
          if (p.adminAuthStatus) setAdminAuthStatus(p.adminAuthStatus);
          if (msg.type === 'sync:init') {
            if (Array.isArray(p.orders)) setOrders(p.orders);
            if (Array.isArray(p.chatMessages)) setChatMessages(p.chatMessages);
            if (Array.isArray(p.notifications)) setNotifications(p.notifications);
          }
          return;
        }

        if (msg.type === 'admin_status:synced' && msg.payload) {
          setAdminAuthStatus(msg.payload as AdminAuthStatus);
          return;
        }

        if (msg.type === 'chat:message' && msg.payload) {
          const incoming = msg.payload as ChatMessage;
          setChatMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
          return;
        }

        if (msg.type === 'order:created' && msg.payload) {
          const created = msg.payload as OrderReceipt;
          setOrders((prev) =>
            prev.some((o) => o.orderNumber === created.orderNumber)
              ? prev
              : [created, ...prev]
          );
          return;
        }

        if (msg.type === 'order:updated' && msg.payload) {
          const updated = msg.payload as OrderReceipt;
          setOrders((prev) =>
            prev.map((o) =>
              o.orderNumber === updated.orderNumber ? updated : o
            )
          );
          return;
        }

        if (msg.type === 'order:deleted' && msg.payload) {
          const { orderNumber } = msg.payload as { orderNumber?: string };
          if (orderNumber) {
            setOrders((prev) =>
              prev.filter((o) => o.orderNumber !== orderNumber)
            );
          }
          return;
        }

        if (msg.type === 'catalog:synced' && Array.isArray(msg.payload)) {
          if (msg.payload.length > 0) {
            setProducts(msg.payload as Product[]);
          }
          return;
        }

        if (msg.type === 'settings:synced' && msg.payload) {
          setStoreSettings(msg.payload as StoreSettings);
          return;
        }

        if (msg.type === 'notification:new' && msg.payload) {
          const notif = msg.payload as AdminNotification;
          setNotifications((prev) =>
            prev.some((n) => n.id === notif.id) ? prev : [notif, ...prev]
          );

          const isAdminAlert =
            currentPageRef.current === 'admin' &&
            (!notif.audience || notif.audience === 'admin');

          const custOrderNums = [
            ...filterOrdersForAccount(
              ordersRef.current,
              currentAccountRef.current
            ).map((o) => o.orderNumber.toUpperCase()),
            ...sessionCreatedOrdersRef.current,
          ];
          const isTargetedCustomerAlert =
            currentPageRef.current !== 'admin' &&
            notif.audience === 'customer' &&
            filterNotificationsForAudience(
              [notif],
              'customer',
              currentAccountRef.current,
              activeCustomerThreadIdRef.current,
              custOrderNums
            ).length > 0;

          if (isAdminAlert || isTargetedCustomerAlert) {
            setLatestToastNotification(notif);
            if (toastTimerRef.current !== null) {
              window.clearTimeout(toastTimerRef.current);
            }
            toastTimerRef.current = window.setTimeout(() => {
              setLatestToastNotification(null);
            }, 6500);
            playSubtleAdminChime();
            dispatchNativeNotification(notif.title, notif.body);
          }
        }
      },
      (status) => {
        setSocketStatus(status);
        if (status === 'connected') {
          socketRef.current?.send('ws:auth', {
            adminToken: getAdminToken(),
            customerToken: getCustomerToken(),
            guestThreadId,
          });
        }
      }
    );

    socketRef.current = client;
    client.connect();

    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      client.disconnect();
      socketRef.current = null;
    };
  }, [guestThreadId]);

  useEffect(() => {
    setSelectedPdpSize(null);
    setIsPdpSizeSheetOpen(false);
  }, [selectedProduct?.id]);

  useEffect(() => {
    const handleScroll = () => {
      setIsTopBarOutOfView(window.scrollY > 28);
      setIsScrolled(window.scrollY > 420);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const closeTransientOverlays = () => {
    setIsChatOpen(false);
    setIsSearchOpen(false);
    setIsCartOpen(false);
    setIsCheckoutOpen(false);
    setIsAccountModalOpen(false);
    setIsMobileMenuOpen(false);
    setIsPdpSizeSheetOpen(false);
  };

  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#/product/')) {
        const slug = hash.replace('#/product/', '');
        const match = productsRef.current.find((p) => p.id === slug);
        if (match) {
          closeTransientOverlays();
          setSelectedProduct(match);
          setCurrentPage('product');
          window.scrollTo({ top: 0 });
          return;
        }
        closeTransientOverlays();
        setSelectedProduct(null);
        setCurrentPage('not_found');
        window.scrollTo({ top: 0 });
        return;
      }
      if (hash.startsWith('#/verify/')) {
        const code = decodeURIComponent(hash.replace('#/verify/', ''));
        closeTransientOverlays();
        setVerifyQueryCode(code);
        setCurrentPage('verify');
        window.scrollTo({ top: 0 });
        return;
      }
      if (hash === '#/account') {
        closeTransientOverlays();
        setCurrentPage('account');
        window.scrollTo({ top: 0 });
        return;
      }
      if (hash === '#/admin') {
        closeTransientOverlays();
        setCurrentPage('admin');
        window.scrollTo({ top: 0 });
        return;
      }
      if (hash === '#/shop') {
        closeTransientOverlays();
        setCurrentPage('collection');
        window.scrollTo({ top: 0 });
        return;
      }
      if (hash === '#/size-guide') {
        closeTransientOverlays();
        setCurrentPage('support');
        window.scrollTo({ top: 0 });
        return;
      }
      if (hash === '#/wishlist') {
        closeTransientOverlays();
        setCurrentPage('wishlist');
        window.scrollTo({ top: 0 });
        return;
      }
      if (hash === '#/' || hash === '#' || hash === '' || hash === '#craft') {
        closeTransientOverlays();
        setCurrentPage('home');
        window.scrollTo({ top: 0 });
        return;
      }
      closeTransientOverlays();
      setCurrentPage('not_found');
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', syncHash);
    window.addEventListener('popstate', syncHash);
    return () => {
      window.removeEventListener('hashchange', syncHash);
      window.removeEventListener('popstate', syncHash);
    };
  }, []);

  useEffect(() => {
    try {
      const serializable = cart.map((item) => ({
        productId: item.product.id,
        size: item.size,
        quantity: item.quantity,
      }));
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        WISHLIST_STORAGE_KEY,
        JSON.stringify(wishlistIds)
      );
    } catch {
      // Ignore storage errors
    }
  }, [wishlistIds]);

  const filteredProducts = useMemo(
    () => filterAndSortProducts(products, filters),
    [products, filters]
  );

  const totals = useMemo(
    () => calculateCartTotals(cart, promoCode),
    [cart, promoCode]
  );

  const customerThreadMessages = useMemo(
    () =>
      filterMessagesForThread(
        chatMessages,
        activeCustomerThreadId,
        currentAccount
      ),
    [chatMessages, activeCustomerThreadId, currentAccount]
  );

  const customerOrderNumbers = useMemo(() => {
    const owned = filterOrdersForAccount(orders, currentAccount).map((o) =>
      o.orderNumber.toUpperCase()
    );
    return Array.from(new Set([...owned, ...sessionCreatedOrdersRef.current]));
  }, [orders, currentAccount]);

  const adminNotifications = useMemo(
    () => filterNotificationsForAudience(notifications, 'admin'),
    [notifications]
  );

  const customerNotifications = useMemo(
    () =>
      filterNotificationsForAudience(
        notifications,
        'customer',
        currentAccount,
        activeCustomerThreadId,
        customerOrderNumbers
      ),
    [notifications, currentAccount, activeCustomerThreadId, customerOrderNumbers]
  );

  const navigateTo = (page: PageRoute, hash: string) => {
    closeTransientOverlays();
    setLatestToastNotification(null);
    setCurrentPage(page);
    if (window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
      window.history.replaceState(null, '', `/${hash}`);
    } else if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    if (page === 'admin' || page === 'account') {
      window.scrollTo(0, 0);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleGoHome = () => {
    setSelectedProduct(null);
    navigateTo('home', '#/');
  };

  const handleNavigateCollection = (
    gender: GenderFilter,
    category: CategoryFilter = 'all'
  ) => {
    setSelectedProduct(null);
    setFilters((prev) => ({ ...prev, gender, category }));
    navigateTo('collection', '#/shop');
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    navigateTo('product', `#/product/${product.id}`);
  };

  const handleGoSupport = () => {
    setSelectedProduct(null);
    navigateTo('support', '#/size-guide');
  };

  const handleGoWishlist = () => {
    setSelectedProduct(null);
    navigateTo('wishlist', '#/wishlist');
  };

  const handleGoAccount = () => {
    setSelectedProduct(null);
    navigateTo('account', '#/account');
  };

  const handleGoAdmin = () => {
    setSelectedProduct(null);
    navigateTo('admin', '#/admin');
  };

  const handleOpenVerifyRoute = (code: string) => {
    setVerifyQueryCode(code);
    navigateTo('verify', `#/verify/${encodeURIComponent(code)}`);
  };

  const handleToggleSize = (size: number) => {
    setFilters((prev) => {
      const exists = prev.sizes.includes(size);
      return {
        ...prev,
        sizes: exists
          ? prev.sizes.filter((s) => s !== size)
          : [...prev.sizes, size],
      };
    });
  };

  const handleQuickSizeFilter = (size: number) => {
    setSelectedProduct(null);
    setFilters((prev) => ({
      ...prev,
      sizes: [size],
    }));
    navigateTo('collection', '#/shop');
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleAddToBag = (product: Product, size: number) => {
    setCart((prev) => addToCart(prev, product, size, 1));
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (
    productId: string,
    size: number,
    nextQuantity: number
  ) => {
    setCart((prev) => updateCartQuantity(prev, productId, size, nextQuantity));
  };

  const handleSubmitGlobalSearch = (query: string) => {
    setSelectedProduct(null);
    setFilters((prev) => ({ ...prev, search: query }));
    navigateTo('collection', '#/shop');
  };

  const handleAdminAuthenticated = (payload: AdminAuthPayload) => {
    setCurrentAdmin(payload.admin);
    setOrders(payload.orders);
    setChatMessages(payload.chatMessages);
    setNotifications(payload.notifications);
    setProducts(payload.products);
    setStoreSettings(payload.settings);
    setAdminAuthStatus(payload.adminAuthStatus);
    sendSocketAuthHandshake();
  };

  const handleSignOutAdmin = async () => {
    await logoutAdminAccount();
    setCurrentAdmin(null);
    setOrders([]);
    setNotifications([]);
    sendSocketAuthHandshake();
  };

  const handleCustomerAuthenticated = (payload: CustomerAuthPayload) => {
    setCurrentAccount(payload.account);
    setOrders(payload.orders);
    setChatMessages(payload.chatMessages);
    setNotifications(payload.notifications);
    if (payload.products.length > 0) setProducts(payload.products);
    if (payload.settings) setStoreSettings(payload.settings);
    sendSocketAuthHandshake();
    setIsAccountModalOpen(false);
    if (pendingCheckoutAfterAuth) {
      setPendingCheckoutAfterAuth(false);
      setIsCheckoutOpen(true);
    }
  };

  const handleSignOutAccount = async () => {
    await logoutCustomerAccount();
    setCurrentAccount(null);
    setOrders([]);
    setNotifications([]);
    setChatMessages([]);
    sendSocketAuthHandshake();
  };

  const handleOrderComplete = async (receipt: OrderReceipt) => {
    const saved = await apiCreateOrder(receipt).catch(() => receipt);
    const upperNum = saved.orderNumber.toUpperCase();
    if (!sessionCreatedOrdersRef.current.includes(upperNum)) {
      sessionCreatedOrdersRef.current.push(upperNum);
    }
    setLastOrder(saved);
    setOrders((prev) =>
      prev.some((o) => o.orderNumber === saved.orderNumber)
        ? prev
        : [saved, ...prev]
    );
    setCart([]);
    setPromoCode('');
  };

  const handleAttachPaymentProof = async (
    orderNumber: string,
    proof: PaymentProof
  ) => {
    const updated = await apiAttachPaymentProof(orderNumber, proof).catch(
      () => null
    );
    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber ? updated || { ...o, paymentProof: proof } : o
      )
    );
  };

  const handleCreateManualOrder = async (newOrder: OrderReceipt) => {
    const saved = await apiCreateOrder(newOrder).catch(() => newOrder);
    setOrders((prev) =>
      prev.some((o) => o.orderNumber === saved.orderNumber)
        ? prev
        : [saved, ...prev]
    );
  };

  const handleUpdateOrderStatus = async (
    orderNumber: string,
    status: OrderStatus
  ) => {
    try {
      const updated = await apiAdminUpdateOrderStatus(orderNumber, status);
      setOrders((prev) =>
        prev.map((o) => (o.orderNumber === orderNumber ? updated : o))
      );
    } catch {
      // Ignore if session expired
    }
  };

  const handleVerifyOrderPayment = async (orderNumber: string) => {
    try {
      const updated = await apiAdminVerifyOrder(orderNumber);
      setOrders((prev) =>
        prev.map((o) => (o.orderNumber === orderNumber ? updated : o))
      );
    } catch {
      // Ignore if session expired
    }
  };

  const handleMarkWhatsappSent = async (orderNumber: string) => {
    try {
      const updated = await apiAdminMarkWhatsapp(orderNumber);
      setOrders((prev) =>
        prev.map((o) => (o.orderNumber === orderNumber ? updated : o))
      );
    } catch {
      // Ignore if session expired
    }
  };

  const handleDeleteOrder = async (orderNumber: string) => {
    try {
      await apiAdminDeleteOrder(orderNumber);
      setOrders((prev) => prev.filter((o) => o.orderNumber !== orderNumber));
    } catch {
      // Ignore if session expired
    }
  };

  const handleAddProduct = async (product: Product) => {
    try {
      const created = await apiCreateProduct(product);
      setProducts((prev) =>
        prev.some((p) => p.id === created.id) ? prev : [created, ...prev]
      );
    } catch {
      // Ignore if session expired
    }
  };

  const handleUpdateProduct = async (updated: Product) => {
    try {
      const saved = await apiUpdateProduct(updated);
      setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      if (selectedProduct?.id === saved.id) {
        setSelectedProduct(saved);
      }
    } catch {
      // Ignore if session expired
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await apiDeleteProduct(productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
    } catch {
      // Ignore if session expired
    }
  };

  const handleUpdateSettings = async (nextSettings: StoreSettings) => {
    try {
      const saved = await apiUpdateSettings(nextSettings);
      setStoreSettings(saved);
    } catch {
      // Ignore if session expired
    }
  };

  const handleToggleAdminRegistration = async (enabled: boolean) => {
    const saved = await apiUpdateSettings({
      adminRegistrationEnabled: enabled,
    });
    setStoreSettings(saved);
    setAdminAuthStatus((prev) => ({
      ...prev,
      registrationEnabled: saved.adminRegistrationEnabled,
    }));
  };

  const handleSendChatMessage = async (
    partial: Omit<ChatMessage, 'id' | 'createdAt'>
  ) => {
    const msgId = `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const threadId = partial.threadId || activeCustomerThreadId;
    const optimistic: ChatMessage = {
      ...partial,
      threadId,
      id: msgId,
      createdAt: new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setChatMessages((prev) =>
      prev.some((m) => m.id === msgId) ? prev : [...prev, optimistic]
    );
    try {
      const saved = await apiSendChatMessage({
        id: msgId,
        threadId,
        sender: partial.sender,
        senderName: partial.senderName,
        customerPhone: partial.customerPhone,
        customerContact: partial.customerContact,
        text: partial.text,
      });
      setChatMessages((prev) =>
        prev.map((m) => (m.id === msgId ? saved : m))
      );
    } catch {
      // Keep local message visible if offline
    }
  };

  const handleAdminSendChat = (threadId: string, text: string) => {
    void handleSendChatMessage({
      threadId,
      sender: 'admin',
      senderName: currentAdmin?.fullName || "aBOKI' Admin Desk",
      text,
    });
  };

  const handleMarkNotificationRead = (
    id: string,
    audience: 'admin' | 'customer'
  ) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    void apiMarkNotificationRead(id, audience).catch(() => undefined);
  };

  const handleMarkAllNotificationsRead = (audience: 'admin' | 'customer') => {
    const targetIds = new Set(
      (audience === 'admin' ? adminNotifications : customerNotifications).map(
        (n) => n.id
      )
    );
    setNotifications((prev) =>
      prev.map((n) => (targetIds.has(n.id) ? { ...n, read: true } : n))
    );
    void apiMarkAllNotificationsRead(audience, activeCustomerThreadId).catch(
      () => undefined
    );
  };

  const handleResetDemoData = async () => {
    try {
      const fresh = await apiResetAdminData();
      setProducts(fresh.products);
      setOrders(fresh.orders);
      setChatMessages(fresh.chatMessages);
      setStoreSettings(fresh.settings);
      setNotifications(fresh.notifications);
    } catch {
      // Ignore if session expired
    }
  };

  const breadcrumbs = useMemo(() => {
    if (currentPage === 'collection') {
      const genderLabel =
        filters.gender === 'women'
          ? 'Women'
          : filters.gender === 'men'
            ? 'Men'
            : 'Collection';
      const catLabel =
        filters.category === 'all'
          ? 'Shoes'
          : filters.category.charAt(0).toUpperCase() + filters.category.slice(1);
      return [{ label: genderLabel }, { label: catLabel }];
    }
    if (currentPage === 'product' && selectedProduct) {
      return [
        {
          label:
            selectedProduct.gender === 'women'
              ? 'Women'
              : selectedProduct.gender === 'men'
                ? 'Men'
                : 'Collection',
          onClick: () =>
            handleNavigateCollection(
              selectedProduct.gender === 'unisex'
                ? 'all'
                : selectedProduct.gender,
              'all'
            ),
        },
        { label: selectedProduct.name },
      ];
    }
    if (currentPage === 'support') {
      return [{ label: 'EU Size Guide & Support' }];
    }
    if (currentPage === 'wishlist') {
      return [{ label: 'Saved Wishlist' }];
    }
    if (currentPage === 'account') {
      return [{ label: 'Your Account' }];
    }
    if (currentPage === 'verify') {
      return [{ label: 'Payment Verification' }];
    }
    if (currentPage === 'not_found') {
      return [{ label: '404' }];
    }
    return [];
  }, [currentPage, filters.gender, filters.category, selectedProduct]);

  const pageTransitionKey =
    currentPage === 'product' && selectedProduct
      ? `product-${selectedProduct.id}`
      : currentPage;

  if (!isOnline || isOfflinePreview) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<RouteFallback />}>
          <OfflinePage
            savedBagCount={totals.itemCount}
            onRestored={() => {
              setIsOnline(true);
              setIsOfflinePreview(false);
              void apiFetchHealth().catch(() => {});
            }}
            onDismissPreview={() => {
              if (window.location.search.includes('offline=1')) {
                window.history.replaceState(
                  null,
                  '',
                  `${window.location.pathname}${window.location.hash || '#/'}`
                );
              }
            }}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  if (currentPage === 'admin') {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<RouteFallback />}>
          {!currentAdmin ? (
            <AdminAuthScreen
              initialStatus={adminAuthStatus}
              onAuthenticated={handleAdminAuthenticated}
              onBackHome={handleGoHome}
            />
          ) : (
            <AdminPanelPage
              adminUser={currentAdmin}
              adminAuthStatus={adminAuthStatus}
              products={products}
              orders={orders}
              chatMessages={chatMessages}
              storeSettings={storeSettings}
              notifications={adminNotifications}
              socketStatus={socketStatus}
              latestToastNotification={
                latestToastNotification &&
                (!latestToastNotification.audience ||
                  latestToastNotification.audience === 'admin')
                  ? latestToastNotification
                  : null
              }
              onExitAdmin={handleGoHome}
              onSignOutAdmin={() => void handleSignOutAdmin()}
              onPreviewProduct={handleSelectProduct}
              onUpdateOrderStatus={(n, s) => void handleUpdateOrderStatus(n, s)}
              onVerifyOrderPayment={(n) => void handleVerifyOrderPayment(n)}
              onMarkWhatsappSent={(n) => void handleMarkWhatsappSent(n)}
              onCreateManualOrder={(o) => void handleCreateManualOrder(o)}
              onDeleteOrder={(n) => void handleDeleteOrder(n)}
              onAddProduct={(p) => void handleAddProduct(p)}
              onUpdateProduct={(p) => void handleUpdateProduct(p)}
              onDeleteProduct={(id) => void handleDeleteProduct(id)}
              onAdminSendChat={handleAdminSendChat}
              onUpdateSettings={(s) => void handleUpdateSettings(s)}
              onToggleAdminRegistration={handleToggleAdminRegistration}
              onResetDemoData={() => void handleResetDemoData()}
              onOpenVerifyRoute={handleOpenVerifyRoute}
              onMarkNotificationRead={(id) =>
                handleMarkNotificationRead(id, 'admin')
              }
              onMarkAllNotificationsRead={() =>
                handleMarkAllNotificationsRead('admin')
              }
              onDismissToast={() => setLatestToastNotification(null)}
            />
          )}
        </Suspense>
      </MotionConfig>
    );
  }

  if (currentPage === 'account') {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<RouteFallback />}>
          <CustomerAccountPage
            account={currentAccount}
            threadId={activeCustomerThreadId}
            orders={orders}
            products={products}
            wishlistIds={wishlistIds}
            chatMessages={customerThreadMessages}
            notifications={customerNotifications}
            storeSettings={storeSettings}
            socketStatus={socketStatus}
            latestToastNotification={
              latestToastNotification &&
              latestToastNotification.audience === 'customer'
                ? latestToastNotification
                : null
            }
            onExitAccount={handleGoHome}
            onAuthenticate={handleCustomerAuthenticated}
            onSignOut={() => void handleSignOutAccount()}
            onSendMessage={(msg) => void handleSendChatMessage(msg)}
            onAttachPaymentProof={(n, p) => void handleAttachPaymentProof(n, p)}
            onOpenVerifyRoute={handleOpenVerifyRoute}
            onSelectProduct={handleSelectProduct}
            onQuickAdd={handleAddToBag}
            onExploreCollection={() => handleNavigateCollection('all', 'all')}
            onMarkNotificationRead={(id) =>
              handleMarkNotificationRead(id, 'customer')
            }
            onMarkAllNotificationsRead={() =>
              handleMarkAllNotificationsRead('customer')
            }
            onDismissToast={() => setLatestToastNotification(null)}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-white text-black">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[120] focus:bg-black focus:text-white focus:px-4 focus:py-2 focus:text-xs focus:font-bold"
        >
          Skip to main content
        </a>

        <Header
          currentPage={currentPage}
          currentAccount={currentAccount}
          breadcrumbs={breadcrumbs}
          cartCount={totals.itemCount}
          wishlistCount={wishlistIds.length}
          isScrolled={isScrolled}
          onGoHome={handleGoHome}
          onGoWishlist={handleGoWishlist}
          onGoAccount={handleGoAccount}
          onGoSupport={handleGoSupport}
          onOpenCart={() => setIsCartOpen(true)}
          onToggleSearch={() => setIsSearchOpen(true)}
          onNavigateCollection={handleNavigateCollection}
        />

        <main id="main-content" className="flex-1">
          {lastOrder && (
            <div className="bg-[#F5F5F5] border-b border-neutral-300 px-4 py-2.5 text-center text-xs sm:text-sm">
              Order{' '}
              <span className="font-bold tabular-nums">
                #{lastOrder.orderNumber}
              </span>{' '}
              ({lastOrder.verificationCode}) recorded for{' '}
              {lastOrder.customer.fullName}.{' '}
              <button
                type="button"
                onClick={handleGoAccount}
                className="underline font-semibold ml-2"
              >
                Track in Account
              </button>
              <button
                type="button"
                onClick={() => handleOpenVerifyRoute(lastOrder.verificationCode)}
                className="underline font-semibold ml-3"
              >
                Verify Receipt
              </button>
              <button
                type="button"
                onClick={() => setLastOrder(null)}
                className="underline font-semibold ml-3 text-neutral-700"
              >
                Dismiss
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={pageTransitionKey}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              {currentPage === 'home' && (
                <>
                  <HeroSection
                    products={products}
                    currentAccount={currentAccount}
                    cartCount={totals.itemCount}
                    wishlistCount={wishlistIds.length}
                    wishlistIds={wishlistIds}
                    isScrolled={isScrolled}
                    isTopBarOutOfView={isTopBarOutOfView}
                    onGoHome={handleGoHome}
                    onGoWishlist={handleGoWishlist}
                    onGoAccount={handleGoAccount}
                    onGoSupport={handleGoSupport}
                    onOpenCart={() => setIsCartOpen(true)}
                    onToggleSearch={() => setIsSearchOpen(true)}
                    onNavigateCollection={handleNavigateCollection}
                    onToggleWishlist={handleToggleWishlist}
                    onSelectProduct={handleSelectProduct}
                    onQuickAdd={handleAddToBag}
                    onFilterBySize={handleQuickSizeFilter}
                  />

                  <AsSeenOnSection />
                </>
              )}

              {currentPage === 'collection' && (
                <Suspense fallback={<RouteFallback />}>
                  <CollectionPage
                    products={filteredProducts}
                    totalCount={products.length}
                    filters={filters}
                    wishlistIds={wishlistIds}
                    showSearchHighlight={false}
                    onToggleWishlist={handleToggleWishlist}
                    onUpdateFilters={(partial) =>
                      setFilters((prev) => ({ ...prev, ...partial }))
                    }
                    onToggleSize={handleToggleSize}
                    onResetFilters={handleResetFilters}
                    onSelectProduct={handleSelectProduct}
                    onQuickAdd={handleAddToBag}
                    onGoSupport={handleGoSupport}
                  />
                </Suspense>
              )}

              {currentPage === 'product' && selectedProduct && (
                <Suspense fallback={<RouteFallback />}>
                  <ProductDetailPage
                    product={selectedProduct}
                    products={products}
                    selectedSize={selectedPdpSize}
                    onSelectSize={setSelectedPdpSize}
                    isSizeSheetOpen={isPdpSizeSheetOpen}
                    onCloseSizeSheet={() => setIsPdpSizeSheetOpen(false)}
                    isWishlisted={wishlistIds.includes(selectedProduct.id)}
                    onToggleWishlist={handleToggleWishlist}
                    onAddToBag={handleAddToBag}
                    onSelectProduct={handleSelectProduct}
                    onBackToCollection={() => navigateTo('collection', '#/shop')}
                    onGoSupport={handleGoSupport}
                    onSelectCategory={handleNavigateCollection}
                  />
                </Suspense>
              )}

              {currentPage === 'support' && (
                <Suspense fallback={<RouteFallback />}>
                  <SupportSizePage
                    onFilterBySize={handleQuickSizeFilter}
                    onBrowseAll={() => handleNavigateCollection('all', 'all')}
                  />
                </Suspense>
              )}

              {currentPage === 'wishlist' && (
                <Suspense fallback={<RouteFallback />}>
                  <WishlistPage
                    products={products}
                    wishlistIds={wishlistIds}
                    onToggleWishlist={handleToggleWishlist}
                    onSelectProduct={handleSelectProduct}
                    onQuickAdd={handleAddToBag}
                    onExploreCollection={() =>
                      handleNavigateCollection('all', 'all')
                    }
                  />
                </Suspense>
              )}

              {currentPage === 'verify' && (
                <Suspense fallback={<RouteFallback />}>
                  <VerifyOrderPage
                    queryCode={verifyQueryCode}
                    orders={orders}
                    storeSettings={storeSettings}
                    onBackHome={handleGoHome}
                  />
                </Suspense>
              )}

              {currentPage === 'not_found' && (
                <Suspense fallback={<RouteFallback />}>
                  <NotFoundPage
                    requestedPath={
                      typeof window !== 'undefined'
                        ? `${window.location.pathname}${window.location.hash}`
                        : undefined
                    }
                    onGoHome={handleGoHome}
                    onBrowseCollection={() => handleNavigateCollection('all', 'all')}
                    onGoSupport={handleGoSupport}
                  />
                </Suspense>
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer
          onNavigateCollection={handleNavigateCollection}
          onGoSupport={handleGoSupport}
          onGoWishlist={handleGoWishlist}
          onGoAccount={handleGoAccount}
          onGoAdmin={handleGoAdmin}
          onOpenChat={() => setIsChatOpen(true)}
        />

        {/* Storefront Customer Live Toast */}
        {latestToastNotification &&
          latestToastNotification.audience === 'customer' && (
            <div
              role="status"
              aria-live="polite"
              data-testid="storefront-customer-toast"
              className="fixed bottom-20 lg:bottom-20 right-4 z-[85] w-[calc(100vw-2rem)] sm:w-96 bg-black text-white border border-neutral-700 rounded-xl shadow-2xl p-4 flex items-start gap-3"
            >
              <div className="w-8 h-8 rounded-lg bg-neutral-800 border border-neutral-700 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4 text-white" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white truncate">
                  {latestToastNotification.title}
                </p>
                <p className="text-[11px] text-neutral-300 line-clamp-2 mt-0.5">
                  {latestToastNotification.body}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    handleMarkNotificationRead(
                      latestToastNotification.id,
                      'customer'
                    );
                    setLatestToastNotification(null);
                    handleGoAccount();
                  }}
                  className="mt-2 text-[11px] font-semibold text-white underline underline-offset-4 hover:text-neutral-300"
                >
                  Open Account Dashboard
                </button>
              </div>
              <button
                type="button"
                onClick={() => setLatestToastNotification(null)}
                aria-label="Dismiss notification toast"
                className="p-1 text-neutral-400 hover:text-white transition-colors shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

        {/* Desktop Floating Concierge Chat Pill */}
        <button
          type="button"
          onClick={() => setIsChatOpen(true)}
          data-testid="desktop-chat-trigger"
          aria-label={t('mobile.conciergePill')}
          className="hidden lg:inline-flex fixed bottom-5 right-5 z-40 items-center gap-2 rounded-full bg-black text-white px-5 h-11 text-xs font-bold uppercase tracking-[0.14em] shadow-lg border border-neutral-700 hover:bg-neutral-800 transition-colors"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span>{t('mobile.conciergePill')}</span>
        </button>

        <MobileBottomDock
          currentPage={currentPage}
          isMenuOpen={isMobileMenuOpen}
          cartCount={totals.itemCount}
          selectedPdpSize={selectedPdpSize}
          selectedPdpPrice={selectedProduct?.price}
          onGoHome={() => {
            setIsMobileMenuOpen(false);
            handleGoHome();
          }}
          onOpenSearch={() => {
            setIsMobileMenuOpen(false);
            setIsSearchOpen(true);
          }}
          onToggleMenu={() => setIsMobileMenuOpen((prev) => !prev)}
          onOpenSupport={() => {
            setIsMobileMenuOpen(false);
            setIsChatOpen(true);
          }}
          onOpenCart={() => {
            setIsMobileMenuOpen(false);
            setIsCartOpen(true);
          }}
          onPdpChooseSizeOrAdd={() => {
            if (!selectedProduct) return;
            if (selectedPdpSize !== null) {
              handleAddToBag(selectedProduct, selectedPdpSize);
            } else {
              setIsPdpSizeSheetOpen(true);
            }
          }}
        />

        <Suspense fallback={null}>
          {isMobileMenuOpen && (
            <MobileNavDrawer
              isOpen={isMobileMenuOpen}
              currentAccount={currentAccount}
              wishlistCount={wishlistIds.length}
              onClose={() => setIsMobileMenuOpen(false)}
              onGoHome={handleGoHome}
              onGoWishlist={handleGoWishlist}
              onGoAccount={handleGoAccount}
              onGoSupport={handleGoSupport}
              onOpenChat={() => setIsChatOpen(true)}
              onNavigateCollection={handleNavigateCollection}
              onQuickSizeFilter={handleQuickSizeFilter}
            />
          )}

          {isSearchOpen && (
            <SearchOverlay
              isOpen={isSearchOpen}
              products={products}
              onClose={() => setIsSearchOpen(false)}
              onSelectProduct={handleSelectProduct}
              onSubmitSearch={handleSubmitGlobalSearch}
              onSelectSize={handleQuickSizeFilter}
            />
          )}

          {isChatOpen && (
            <ChatConciergeDrawer
              isOpen={isChatOpen}
              threadId={activeCustomerThreadId}
              account={currentAccount}
              messages={customerThreadMessages}
              storeSettings={storeSettings}
              socketStatus={socketStatus}
              onClose={() => setIsChatOpen(false)}
              onSendMessage={(msg) => void handleSendChatMessage(msg)}
              onGoSizeGuide={handleGoSupport}
            />
          )}

          {isCartOpen && (
            <CartDrawer
              isOpen={isCartOpen}
              items={cart}
              promoCode={promoCode}
              onApplyPromoCode={setPromoCode}
              onUpdateQuantity={handleUpdateQuantity}
              onClose={() => setIsCartOpen(false)}
              onProceedToCheckout={() => {
                setIsCartOpen(false);
                if (!currentAccount) {
                  setAccountModalReason('checkout');
                  setPendingCheckoutAfterAuth(true);
                  setIsAccountModalOpen(true);
                } else {
                  setIsCheckoutOpen(true);
                }
              }}
            />
          )}

          {isAccountModalOpen && (
            <AccountAuthModal
              isOpen={isAccountModalOpen}
              reason={accountModalReason}
              onClose={() => {
                setIsAccountModalOpen(false);
                setPendingCheckoutAfterAuth(false);
              }}
              onComplete={handleCustomerAuthenticated}
            />
          )}

          {isCheckoutOpen && (
            <CheckoutModal
              isOpen={isCheckoutOpen}
              account={currentAccount}
              items={cart}
              promoCode={promoCode}
              onClose={() => setIsCheckoutOpen(false)}
              onOrderComplete={(receipt) => void handleOrderComplete(receipt)}
            />
          )}
        </Suspense>
      </div>
    </MotionConfig>
  );
}
