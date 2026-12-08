import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  Menu,
  MessageCircle,
  Package,
  QrCode,
  Send,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Truck,
  User,
  UserPlus,
  Wifi,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BRAND_LOGO } from '../data/catalog';
import {
  apiClaimCustomerOrder,
  CustomerAuthPayload,
  loginCustomerAccount,
  registerCustomerAccount,
} from '../services/apiClient';
import {
  AdminNotification,
  ChatMessage,
  CustomerAccount,
  OrderReceipt,
  PaymentProof,
  Product,
  StoreSettings,
} from '../types/shop';
import {
  filterOrdersForAccount,
  validateAccountLogin,
  validateAccountRegistration,
} from '../utils/accountLogic';
import { downloadPaymentVerificationPdf } from '../utils/pdfGenerator';
import {
  requestNativeNotificationPermission,
  SocketConnectionStatus,
} from '../utils/realtimeClient';
import {
  formatCurrency,
  isSafeProofImageUrl,
  uploadPaymentProofFile,
} from '../utils/shopLogic';
import { PaymentVerificationModal } from './PaymentVerificationModal';
import {
  CustomerDashboardTab,
  CustomerSidebar,
} from './customer/CustomerSidebar';

interface CustomerAccountPageProps {
  account: CustomerAccount | null;
  threadId: string;
  orders: OrderReceipt[];
  products: Product[];
  wishlistIds: string[];
  chatMessages: ChatMessage[];
  notifications: AdminNotification[];
  storeSettings: StoreSettings;
  socketStatus: SocketConnectionStatus;
  latestToastNotification: AdminNotification | null;
  onExitAccount: () => void;
  onAuthenticate: (payload: CustomerAuthPayload) => void;
  onSignOut: () => void;
  onSendMessage: (msg: Omit<ChatMessage, 'id' | 'createdAt'>) => void;
  onAttachPaymentProof: (orderNumber: string, proof: PaymentProof) => void;
  onOpenVerifyRoute: (code: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size: number) => void;
  onExploreCollection: () => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onDismissToast: () => void;
}

const TAB_TITLES: Record<
  CustomerDashboardTab,
  { title: string; subtitle: string }
> = {
  overview: {
    title: 'Client Overview',
    subtitle: 'Track live order status, MoMo verification, and assigned PDFs',
  },
  orders: {
    title: 'Orders & Tracking',
    subtitle: 'Upload MoMo payment receipts and monitor courier dispatch live',
  },
  certificates: {
    title: 'Proof & QR Certificates',
    subtitle: 'Manage payment screenshots and download admin-verified PDFs',
  },
  chat: {
    title: 'Direct Concierge DM',
    subtitle: 'Private 1-on-1 messaging thread with aBOKI’ Admin Desk',
  },
  wishlist: {
    title: 'Wishlist & Profile',
    subtitle: 'Saved footwear silhouettes and registered account details',
  },
};

function OrderProgressPipeline({ order }: { order: OrderReceipt }) {
  const isCancelled = order.status === 'cancelled';
  const step1Done = true;
  const step2Done = order.paymentStatus === 'verified';
  const step3Done =
    order.status === 'dispatched' || order.status === 'delivered';
  const step4Done = order.status === 'delivered';

  if (isCancelled) {
    return (
      <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-xs font-semibold text-red-700">
        <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Order Cancelled — Message Concierge for support</span>
      </div>
    );
  }

  const steps = [
    { label: 'Order Placed', done: step1Done, sub: order.createdAt },
    {
      label: 'MoMo Verification',
      done: step2Done,
      sub: step2Done
        ? order.verifiedAt || 'Verified by Admin'
        : order.paymentProof
          ? 'Proof under admin review'
          : 'Upload MoMo proof',
    },
    {
      label: 'Dispatched',
      done: step3Done,
      sub: step3Done ? 'Out with courier' : 'Queued for dispatch',
    },
    {
      label: 'Delivered',
      done: step4Done,
      sub: step4Done ? 'Completed' : 'Pending arrival',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
      {steps.map((st, idx) => (
        <div
          key={st.label}
          className={`p-3 rounded-lg border transition-colors ${
            st.done ? 'border-black bg-neutral-50' : 'border-neutral-200 bg-white'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5 mb-1">
            <span className="text-[11px] font-bold tabular-nums text-neutral-500">
              0{idx + 1}
            </span>
            {st.done ? (
              <CheckCircle2
                className="w-3.5 h-3.5 text-emerald-700 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <Clock
                className="w-3.5 h-3.5 text-amber-600 shrink-0"
                aria-hidden="true"
              />
            )}
          </div>
          <p className="text-xs font-semibold text-black">{st.label}</p>
          <p className="text-[11px] text-neutral-500 truncate mt-0.5">{st.sub}</p>
        </div>
      ))}
    </div>
  );
}

export function CustomerAccountPage({
  account,
  threadId,
  orders,
  products,
  wishlistIds,
  chatMessages,
  notifications,
  storeSettings,
  socketStatus,
  latestToastNotification,
  onExitAccount,
  onAuthenticate,
  onSignOut,
  onSendMessage,
  onAttachPaymentProof,
  onOpenVerifyRoute,
  onSelectProduct,
  onQuickAdd,
  onExploreCollection,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onDismissToast,
}: CustomerAccountPageProps) {
  const [activeTab, setActiveTab] = useState<CustomerDashboardTab>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [nativePermission, setNativePermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );
  const [selectedCertOrderNumber, setSelectedCertOrderNumber] = useState<
    string | null
  >(null);

  const [linkedOrderInput, setLinkedOrderInput] = useState('');
  const [linkedOrderNumbers, setLinkedOrderNumbers] = useState<string[]>([]);
  const [claimMessage, setClaimMessage] = useState<string | null>(null);
  const [chatDraft, setChatDraft] = useState('');

  // Proof upload state per order
  const [uploadingOrderNo, setUploadingOrderNo] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [momoRefsByOrder, setMomoRefsByOrder] = useState<Record<string, string>>(
    {}
  );

  // Auth Portal form when signed out
  const [authMode, setAuthMode] = useState<'register' | 'login'>('login');
  const [fullName, setFullName] = useState('');
  const [contact, setContact] = useState('');
  const [country, setCountry] = useState('Rwanda');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authServerError, setAuthServerError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const notifContainerRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const prevAccountRef = useRef<CustomerAccount | null>(account);

  useEffect(() => {
    const prev = prevAccountRef.current;
    prevAccountRef.current = account;
    if (prev && !account) {
      setAuthMode('login');
      setPassword('');
      setShowPassword(false);
      setErrors({});
      setAuthServerError(null);
      setLinkedOrderNumbers([]);
      setClaimMessage(null);
      setActiveTab('overview');
    } else if (!prev && account) {
      setPassword('');
      setShowPassword(false);
      setErrors({});
      setAuthServerError(null);
    }
  }, [account]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        notifOpen &&
        notifContainerRef.current &&
        !notifContainerRef.current.contains(e.target as Node)
      ) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen]);

  useEffect(() => {
    if (activeTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeTab, chatMessages.length]);

  const clientOrders = useMemo(
    () => filterOrdersForAccount(orders, account, linkedOrderNumbers),
    [orders, account, linkedOrderNumbers]
  );

  const clientTotals = useMemo(() => {
    const active = clientOrders.filter((o) => o.status !== 'cancelled');
    const totalSpent = active.reduce((sum, o) => sum + o.totals.total, 0);
    const verifiedCount = active.filter(
      (o) => o.paymentStatus === 'verified'
    ).length;
    const assignedCertCount = active.filter(
      (o) => o.paymentStatus === 'verified' || Boolean(o.certificateAssignedAt)
    ).length;
    const pendingCount = active.filter(
      (o) => o.paymentStatus !== 'verified'
    ).length;
    return {
      count: clientOrders.length,
      totalSpent,
      verifiedCount,
      assignedCertCount,
      pendingCount,
    };
  }, [clientOrders]);

  const unreadNotifsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds]
  );

  const selectedCertOrder = useMemo(
    () =>
      clientOrders.find((o) => o.orderNumber === selectedCertOrderNumber) ||
      orders.find((o) => o.orderNumber === selectedCertOrderNumber) ||
      null,
    [clientOrders, orders, selectedCertOrderNumber]
  );

  const handleInlineAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthServerError(null);

    if (authMode === 'register') {
      const res = validateAccountRegistration(
        { fullName, contact, country, password },
        true
      );
      if (!res.isValid) {
        setErrors(res.errors);
        return;
      }
      setErrors({});
      setAuthSubmitting(true);
      try {
        const payload = await registerCustomerAccount({
          fullName: fullName.trim(),
          contact: contact.trim(),
          country: country.trim() || 'Rwanda',
          password,
        });
        onAuthenticate(payload);
      } catch (err) {
        setAuthServerError(
          err instanceof Error ? err.message : 'Unable to register account.'
        );
      } finally {
        setAuthSubmitting(false);
      }
      return;
    }

    const loginCheck = validateAccountLogin({ contact, password });
    if (!loginCheck.isValid) {
      setErrors(loginCheck.errors);
      return;
    }
    setErrors({});
    setAuthSubmitting(true);
    try {
      const payload = await loginCustomerAccount({
        contact: contact.trim(),
        password,
      });
      onAuthenticate(payload);
    } catch (err) {
      setAuthServerError(
        err instanceof Error ? err.message : 'Invalid credentials.'
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLinkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimMessage(null);
    const clean = linkedOrderInput.trim().toUpperCase().replace(/^#/, '');
    if (!clean) return;
    try {
      const claimed = await apiClaimCustomerOrder(clean);
      if (!linkedOrderNumbers.includes(claimed.orderNumber.toUpperCase())) {
        setLinkedOrderNumbers((prev) => [
          ...prev,
          claimed.orderNumber.toUpperCase(),
        ]);
      }
      setClaimMessage(`Order #${claimed.orderNumber} linked to your view.`);
      setLinkedOrderInput('');
    } catch (err) {
      setClaimMessage(
        err instanceof Error ? err.message : 'Unable to link order.'
      );
    }
  };

  const handleUploadProofForOrder = async (
    orderNumber: string,
    file?: File
  ) => {
    if (!file) return;
    setUploadError(null);
    setUploadingOrderNo(orderNumber);
    try {
      const uploaded = await uploadPaymentProofFile(file, {
        orderNumber,
        momoReference: momoRefsByOrder[orderNumber] || '',
      });
      onAttachPaymentProof(orderNumber, uploaded);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload payment proof.'
      );
    } finally {
      setUploadingOrderNo(null);
    }
  };

  const handleSendClientChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDraft.trim() || !account) return;
    onSendMessage({
      threadId,
      sender: 'customer',
      senderName: account.fullName,
      customerPhone: account.phone || undefined,
      customerContact: account.contact,
      accountId: account.id,
      text: chatDraft.trim(),
    });
    setChatDraft('');
  };

  const handleEnableNativeAlerts = async () => {
    const result = await requestNativeNotificationPermission();
    setNativePermission(result);
  };

  const handleNotificationNavigate = (notif: AdminNotification) => {
    onMarkNotificationRead(notif.id);
    setNotifOpen(false);
    if (notif.type === 'chat') {
      setActiveTab('chat');
    } else if (notif.type === 'certificate_assigned' || notif.type === 'payment') {
      setActiveTab('certificates');
    } else {
      setActiveTab('orders');
    }
  };

  if (!account) {
    return (
      <main
        id="main-content"
        className="min-h-screen bg-[#F7F7F7] px-4 py-12 flex flex-col items-center justify-center text-black"
      >
        <div className="w-full max-w-md space-y-4">
          <button
            type="button"
            onClick={onExitAccount}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 hover:text-black transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Storefront</span>
          </button>

          <div className="bg-white border border-black rounded-xl overflow-hidden shadow-sm">
            <div className="bg-black text-white px-6 py-5 flex items-center gap-3">
              <img
                src={BRAND_LOGO}
                alt="aBOKI' Shop"
                className="w-9 h-9 object-contain border border-neutral-700 shrink-0"
              />
              <div>
                <h1 className="text-base font-bold uppercase tracking-[0.14em]">
                  Client Account Portal
                </h1>
                <p className="text-xs text-neutral-300">
                  Register or sign in to track orders, upload MoMo proof &amp; receive PDFs
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div
                role="tablist"
                aria-label="Customer authentication mode"
                className="grid grid-cols-2 gap-2 p-1 bg-neutral-100 rounded-lg border border-neutral-200"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'login'}
                  data-testid="customer-auth-tab-login"
                  onClick={() => {
                    setAuthMode('login');
                    setErrors({});
                    setAuthServerError(null);
                  }}
                  className={`min-h-[38px] rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    authMode === 'login'
                      ? 'bg-black text-white'
                      : 'text-neutral-700 hover:text-black'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign In</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'register'}
                  data-testid="customer-auth-tab-register"
                  onClick={() => {
                    setAuthMode('register');
                    setErrors({});
                    setAuthServerError(null);
                  }}
                  className={`min-h-[38px] rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    authMode === 'register'
                      ? 'bg-black text-white'
                      : 'text-neutral-700 hover:text-black'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Create Account</span>
                </button>
              </div>

              {authServerError && (
                <div
                  role="alert"
                  data-testid="customer-auth-error"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
                >
                  {authServerError}
                </div>
              )}

              <form
                onSubmit={handleInlineAuth}
                noValidate
                data-testid="customer-auth-form"
                className="space-y-4"
              >
                {authMode === 'register' && (
                  <div>
                    <label
                      htmlFor="page-acct-name"
                      className="block text-xs font-semibold text-neutral-800 mb-1"
                    >
                      Full Name *
                    </label>
                    <input
                      id="page-acct-name"
                      data-testid="customer-auth-name-input"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Patrick Mugisha"
                      className="w-full min-h-[42px] px-3.5 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:border-black"
                    />
                    {errors.fullName && (
                      <p role="alert" className="text-xs font-semibold text-red-700 mt-1">
                        {errors.fullName}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="page-acct-contact"
                    className="block text-xs font-semibold text-neutral-800 mb-1"
                  >
                    Email or Phone Number *
                  </label>
                  <input
                    id="page-acct-contact"
                    data-testid="customer-auth-contact-input"
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="email@domain.com or +250 788..."
                    className="w-full min-h-[42px] px-3.5 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:border-black"
                  />
                  {errors.contact && (
                    <p role="alert" className="text-xs font-semibold text-red-700 mt-1">
                      {errors.contact}
                    </p>
                  )}
                </div>

                {authMode === 'register' && (
                  <div>
                    <label
                      htmlFor="page-acct-country"
                      className="block text-xs font-semibold text-neutral-800 mb-1"
                    >
                      Country *
                    </label>
                    <input
                      id="page-acct-country"
                      data-testid="customer-auth-country-input"
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Rwanda"
                      className="w-full min-h-[42px] px-3.5 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:border-black"
                    />
                    {errors.country && (
                      <p role="alert" className="text-xs font-semibold text-red-700 mt-1">
                        {errors.country}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="page-acct-password"
                    className="block text-xs font-semibold text-neutral-800 mb-1"
                  >
                    Password *
                  </label>
                  <div className="relative">
                    <input
                      id="page-acct-password"
                      data-testid="customer-auth-password-input"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      autoComplete={
                        authMode === 'register'
                          ? 'new-password'
                          : 'current-password'
                      }
                      className="w-full min-h-[42px] pl-3.5 pr-11 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:border-black"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center text-neutral-600 hover:text-black"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p role="alert" className="text-xs font-semibold text-red-700 mt-1">
                      {errors.password}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  data-testid="customer-auth-submit-btn"
                  className="w-full min-h-[44px] rounded-lg bg-black text-white text-xs font-semibold uppercase tracking-[0.14em] hover:bg-neutral-800 transition-colors disabled:opacity-60"
                >
                  {authSubmitting
                    ? 'Verifying...'
                    : authMode === 'register'
                      ? 'Create Client Account'
                      : 'Sign In to Dashboard'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const activeMeta = TAB_TITLES[activeTab];

  return (
    <section
      aria-label="aBOKI' Shop Client Dashboard"
      data-testid="customer-account-dashboard"
      className={`min-h-screen lg:h-screen lg:h-[100dvh] lg:overflow-hidden bg-[#F7F7F7] text-black flex transition-[padding] duration-200 ${
        sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[256px]'
      }`}
    >
      {/* Fixed Persistent Left Sidebar (Desktop) & Drawer (Mobile) */}
      <CustomerSidebar
        account={account}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileDrawerOpen}
        onCloseMobile={() => setMobileDrawerOpen(false)}
        onExitAccount={onExitAccount}
        onSignOut={onSignOut}
        counts={{
          orders: clientTotals.count,
          certificates: clientTotals.assignedCertCount,
          messages: chatMessages.length,
          wishlist: wishlistProducts.length,
        }}
      />

      {/* Independently Scrollable Right Workspace */}
      <div
        data-testid="customer-main-scroll"
        className="flex-1 min-w-0 flex flex-col lg:h-screen lg:h-[100dvh] lg:overflow-y-auto overflow-x-hidden overscroll-contain"
      >
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-neutral-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              data-testid="customer-mobile-menu-btn"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open customer navigation drawer"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-neutral-200 text-black hover:border-black transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <nav aria-label="Customer workspace breadcrumb" className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-neutral-500 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className="hover:text-black transition-colors"
                >
                  aBOKI&apos; Client
                </button>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-black truncate">
                  {activeMeta.title}
                </span>
              </div>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <span
              data-testid="customer-socket-status"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-neutral-50 text-[11px] font-medium text-neutral-700"
            >
              <Wifi
                className={`w-3.5 h-3.5 ${
                  socketStatus === 'connected'
                    ? 'text-emerald-600'
                    : 'text-amber-600'
                }`}
                aria-hidden="true"
              />
              <span>{socketStatus === 'connected' ? 'Live' : 'Syncing'}</span>
            </span>

            {/* Bidirectional Customer Notification Center */}
            <div ref={notifContainerRef} className="relative">
              <button
                type="button"
                data-testid="customer-notifications-btn"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label={`Customer Notifications (${unreadNotifsCount} unread)`}
                aria-expanded={notifOpen}
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg border border-neutral-200 bg-white text-black hover:border-black transition-colors"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {unreadNotifsCount > 0 && (
                  <span
                    data-testid="customer-unread-badge"
                    className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-black text-white text-[10px] font-bold tabular-nums flex items-center justify-center"
                  >
                    {unreadNotifsCount > 99 ? '99+' : unreadNotifsCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  data-testid="customer-notifications-panel"
                  className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[68px] sm:top-full sm:mt-2 sm:w-96 bg-white border border-neutral-200 rounded-xl shadow-2xl z-50 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-neutral-200 bg-neutral-50 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-black">
                        Your Order &amp; PDF Alerts
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        Verification PDFs, admin DM replies &amp; dispatch status
                      </p>
                    </div>
                    {unreadNotifsCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-black hover:underline"
                      >
                        <Check className="w-3 h-3" aria-hidden="true" />
                        <span>Mark read</span>
                      </button>
                    )}
                  </div>

                  <div className="px-4 py-2.5 border-b border-neutral-100 bg-white flex items-center justify-between gap-2">
                    <span className="text-[11px] text-neutral-600">
                      Device &amp; mobile push alerts
                    </span>
                    {nativePermission === 'granted' ? (
                      <span className="text-[11px] font-semibold text-emerald-700">
                        Active on device
                      </span>
                    ) : nativePermission === 'unsupported' ? (
                      <span className="text-[11px] text-neutral-400">
                        In-app active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleEnableNativeAlerts}
                        className="px-2.5 py-1 rounded-md bg-black text-white text-[11px] font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap"
                      >
                        {nativePermission === 'denied'
                          ? 'Blocked in browser'
                          : 'Enable Alerts'}
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100">
                    {notifications.length === 0 ? (
                      <p className="py-8 px-4 text-center text-xs text-neutral-500">
                        No notifications yet. Admin payment approvals, assigned PDFs, and concierge replies appear here instantaneously.
                      </p>
                    ) : (
                      notifications.map((notif) => (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => handleNotificationNavigate(notif)}
                          className={`w-full text-left px-4 py-3 hover:bg-neutral-50 transition-colors flex items-start gap-3 ${
                            notif.read
                              ? 'bg-white opacity-75'
                              : 'bg-neutral-50/70'
                          }`}
                        >
                          <div className="mt-0.5">
                            {notif.type === 'chat' ? (
                              <MessageCircle
                                className="w-4 h-4 text-black shrink-0"
                                aria-hidden="true"
                              />
                            ) : notif.type === 'certificate_assigned' ? (
                              <QrCode
                                className="w-4 h-4 text-emerald-700 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <Package
                                className="w-4 h-4 text-black shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-black truncate">
                                {notif.title}
                              </p>
                              <span className="text-[10px] text-neutral-400 tabular-nums shrink-0">
                                {notif.createdAt}
                              </span>
                            </div>
                            <p className="text-[11px] text-neutral-600 line-clamp-2 mt-0.5">
                              {notif.body}
                            </p>
                          </div>
                          {!notif.read && (
                            <span
                              className="w-2 h-2 rounded-full bg-black shrink-0 mt-1.5"
                              aria-label="Unread alert"
                            />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onExploreCollection}
              className="px-3.5 py-2 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap"
            >
              Shop Footwear
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main
          id="main-content"
          className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-6"
        >
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-black tracking-tight">
              {activeMeta.title}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
              {activeMeta.subtitle}
            </p>
          </div>

          {uploadError && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs font-semibold text-red-700 flex items-center justify-between gap-3">
              <span>{uploadError}</span>
              <button
                type="button"
                onClick={() => setUploadError(null)}
                className="underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Executive KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-neutral-500">
                      Your Orders
                    </span>
                    <Package
                      className="w-4 h-4 text-neutral-400"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-2xl font-bold text-black tabular-nums">
                    {clientTotals.count}
                  </p>
                  <p className="text-xs text-neutral-500 tabular-nums">
                    {clientTotals.verifiedCount} verified ·{' '}
                    {clientTotals.pendingCount} pending review
                  </p>
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-neutral-500">
                      Total Spent
                    </span>
                    <Smartphone
                      className="w-4 h-4 text-neutral-400"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-2xl font-bold text-black tabular-nums">
                    {formatCurrency(clientTotals.totalSpent)}
                  </p>
                  <p className="text-xs text-neutral-500">
                    Active MoMo checkout account
                  </p>
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-neutral-500">
                      Assigned QR PDFs
                    </span>
                    <QrCode
                      className="w-4 h-4 text-emerald-700"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-2xl font-bold text-emerald-700 tabular-nums">
                    {clientTotals.assignedCertCount}
                  </p>
                  <p className="text-xs text-neutral-500">
                    Ready for download &amp; courier verification
                  </p>
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-neutral-500">
                      Private DM Thread
                    </span>
                    <MessageCircle
                      className="w-4 h-4 text-neutral-400"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-2xl font-bold text-black tabular-nums">
                    {chatMessages.length}
                  </p>
                  <p className="text-xs text-neutral-500">
                    Direct concierge replies &amp; alerts
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-8 bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                    <div>
                      <h2 className="text-sm font-semibold text-black">
                        Latest Order Progress
                      </h2>
                      <p className="text-xs text-neutral-500">
                        Live verification &amp; fulfillment tracking
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-semibold text-black underline underline-offset-4"
                    >
                      All Orders
                    </button>
                  </div>

                  {clientOrders.length === 0 ? (
                    <div className="py-8 text-center space-y-3">
                      <ShoppingBag
                        className="w-7 h-7 text-neutral-400 mx-auto"
                        aria-hidden="true"
                      />
                      <p className="text-xs text-neutral-500">
                        Place an order or link an Order # inside Orders &amp; Tracking.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {clientOrders.slice(0, 2).map((order) => (
                        <div
                          key={order.orderNumber}
                          className="border border-neutral-200 rounded-lg p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-black tabular-nums">
                                #{order.orderNumber} ·{' '}
                                {formatCurrency(order.totals.total)}
                              </p>
                              <p className="text-xs text-neutral-500">
                                {order.items
                                  .map((i) => `${i.product.name} (EU ${i.size})`)
                                  .join(', ')}
                              </p>
                            </div>
                            {(order.paymentStatus === 'verified' ||
                              order.certificateAssignedAt) && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedCertOrderNumber(order.orderNumber)
                                }
                                className="px-3.5 py-2 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5"
                              >
                                <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>View &amp; Download PDF</span>
                              </button>
                            )}
                          </div>
                          <OrderProgressPipeline order={order} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-4 bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                    <h2 className="text-sm font-semibold text-black">
                      Recent Notifications
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('chat')}
                      className="text-xs font-semibold text-black underline underline-offset-4"
                    >
                      Open DM
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-neutral-500 py-8 text-center">
                      No new notifications yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {notifications.slice(0, 4).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleNotificationNavigate(n)}
                          className="w-full text-left p-3 rounded-lg bg-neutral-50 border border-neutral-200/80 hover:border-black transition-colors space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-black truncate">
                              {n.title}
                            </span>
                            <span className="text-neutral-500 tabular-nums shrink-0">
                              {n.createdAt}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-600 line-clamp-2">
                            {n.body}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ORDERS & TRACKING */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <form
                onSubmit={handleLinkOrder}
                className="bg-white border border-neutral-200 rounded-xl p-4 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <label
                      htmlFor="link-order-number-input"
                      className="text-xs font-semibold text-black block"
                    >
                      Link Existing Order Number
                    </label>
                    <p className="text-[11px] text-neutral-600">
                      Orders placed with {account.contact} appear automatically; paste any matching Order # to track here.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      id="link-order-number-input"
                      type="text"
                      value={linkedOrderInput}
                      onChange={(e) => setLinkedOrderInput(e.target.value)}
                      placeholder="ABK-2026-8412"
                      className="min-h-[38px] px-3 rounded-lg border border-neutral-300 text-xs sm:w-44 focus:outline-none focus:border-black"
                    />
                    <button
                      type="submit"
                      className="min-h-[38px] px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap"
                    >
                      Track Order
                    </button>
                  </div>
                </div>
                {claimMessage && (
                  <p role="status" className="text-xs font-medium text-neutral-700">
                    {claimMessage}
                  </p>
                )}
              </form>

              {clientOrders.length === 0 ? (
                <div className="bg-white border border-neutral-200 rounded-xl p-10 text-center space-y-3">
                  <ShoppingBag
                    className="w-8 h-8 text-neutral-400 mx-auto"
                    aria-hidden="true"
                  />
                  <h2 className="text-sm font-semibold text-black">
                    No orders on your account yet
                  </h2>
                  <p className="text-xs text-neutral-500 max-w-md mx-auto">
                    Place a Mobile Money order or link an existing order number above to track verification and download your official PDF certificate.
                  </p>
                  <button
                    type="button"
                    onClick={onExploreCollection}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-black text-white text-xs font-semibold"
                  >
                    <span>Browse Collection</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {clientOrders.map((order) => {
                    const isVerified = order.paymentStatus === 'verified';
                    const isCertReady =
                      isVerified || Boolean(order.certificateAssignedAt);
                    const uploadingThis = uploadingOrderNo === order.orderNumber;
                    return (
                      <article
                        key={order.orderNumber}
                        data-testid={`customer-order-${order.orderNumber}`}
                        className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3.5">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <h2 className="text-base font-bold text-black tabular-nums">
                                Order #{order.orderNumber}
                              </h2>
                              <span
                                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                  isVerified
                                    ? 'text-emerald-700'
                                    : 'text-amber-700'
                                }`}
                              >
                                {isVerified ? (
                                  <CheckCircle2
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Clock
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                )}
                                <span>
                                  {isVerified
                                    ? 'Payment Verified'
                                    : order.paymentProof
                                      ? 'MoMo Proof Under Review'
                                      : 'Awaiting MoMo Proof'}
                                </span>
                              </span>
                            </div>
                            <p className="text-xs text-neutral-500 tabular-nums">
                              Placed {order.createdAt} · Verification ID:{' '}
                              <span className="font-mono text-black">
                                {order.verificationCode}
                              </span>
                            </p>
                          </div>

                          <div className="text-left sm:text-right">
                            <p className="text-lg font-bold text-black tabular-nums">
                              {formatCurrency(order.totals.total)}
                            </p>
                            <p className="text-[11px] text-neutral-500 uppercase">
                              MTN / Airtel MoMo · {order.customer.city}
                            </p>
                          </div>
                        </div>

                        <OrderProgressPipeline order={order} />

                        {/* Attached Proof or Inline Proof Uploader */}
                        <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-3.5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-black">
                              MoMo Payment Proof ({storeSettings.phone})
                            </p>
                            {order.paymentProof && (
                              <span className="text-[11px] font-medium text-emerald-700">
                                Uploaded {order.paymentProof.uploadedAt}
                              </span>
                            )}
                          </div>

                          {order.paymentProof &&
                            isSafeProofImageUrl(order.paymentProof.url) && (
                              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                                <img
                                  src={order.paymentProof.url}
                                  alt={`Payment proof for ${order.orderNumber}`}
                                  className="w-20 h-20 object-cover rounded-md border border-neutral-300 bg-white shrink-0"
                                />
                                <div className="text-xs text-neutral-600 space-y-0.5 min-w-0">
                                  <p className="font-semibold text-black truncate">
                                    {order.paymentProof.fileName}
                                  </p>
                                  {order.paymentProof.momoReference && (
                                    <p className="tabular-nums">
                                      Ref: {order.paymentProof.momoReference}
                                    </p>
                                  )}
                                  <p className="text-[11px] text-neutral-500">
                                    Storage:{' '}
                                    {order.paymentProof.storage === 'cloudinary'
                                      ? 'Cloudinary Verified Host'
                                      : 'Uploaded Receipt'}
                                  </p>
                                </div>
                              </div>
                            )}

                          {!isVerified && (
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                              <input
                                type="text"
                                aria-label={`MoMo Transaction Reference for order ${order.orderNumber}`}
                                value={momoRefsByOrder[order.orderNumber] || ''}
                                onChange={(e) =>
                                  setMomoRefsByOrder((prev) => ({
                                    ...prev,
                                    [order.orderNumber]: e.target.value,
                                  }))
                                }
                                placeholder="MoMo Transaction ID (optional)"
                                className="min-h-[38px] px-3 rounded-lg border border-neutral-300 bg-white text-xs sm:w-52 focus:outline-none focus:border-black"
                              />
                              <label className="min-h-[38px] px-4 rounded-lg bg-white border border-black text-black text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-black hover:text-white transition-colors">
                                <ImagePlus
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                <span>
                                  {uploadingThis
                                    ? 'Uploading Proof...'
                                    : order.paymentProof
                                      ? 'Replace Proof Screenshot'
                                      : 'Upload MoMo Proof Screenshot'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  disabled={uploadingThis}
                                  onChange={(e) =>
                                    handleUploadProofForOrder(
                                      order.orderNumber,
                                      e.target.files?.[0]
                                    )
                                  }
                                  className="sr-only"
                                />
                              </label>
                            </div>
                          )}
                        </div>

                        {/* Line Items */}
                        <div className="divide-y divide-neutral-100 border-t border-neutral-100 pt-2">
                          {order.items.map((item) => (
                            <div
                              key={`${item.product.id}-${item.size}`}
                              className="py-2.5 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={item.product.image}
                                  alt={item.product.name}
                                  className="w-11 h-12 rounded-md object-cover bg-neutral-100 border border-neutral-200 shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="font-semibold text-black truncate">
                                    {item.product.name}
                                  </p>
                                  <p className="text-neutral-500 tabular-nums">
                                    EU {item.size} × {item.quantity}
                                  </p>
                                </div>
                              </div>
                              <span className="font-semibold text-black tabular-nums shrink-0">
                                {formatCurrency(
                                  item.product.price * item.quantity
                                )}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-neutral-100">
                          <span className="inline-flex items-center gap-1.5 text-xs text-neutral-600">
                            <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {order.customer.address}, {order.customer.city}
                            </span>
                          </span>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab('chat');
                                setChatDraft(
                                  `Checking status for order #${order.orderNumber}`
                                );
                              }}
                              className="min-h-[38px] px-3.5 rounded-lg border border-neutral-300 text-xs font-semibold hover:border-black transition-colors"
                            >
                              DM Admin
                            </button>

                            {isCertReady ? (
                              <button
                                type="button"
                                data-testid={`customer-open-pdf-${order.orderNumber}`}
                                onClick={() =>
                                  setSelectedCertOrderNumber(order.orderNumber)
                                }
                                className="min-h-[38px] px-4 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-neutral-800 transition-colors"
                              >
                                <QrCode
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                <span>View &amp; Download QR PDF</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenVerifyRoute(order.verificationCode)
                                }
                                className="min-h-[38px] px-3.5 rounded-lg border border-neutral-300 text-xs font-semibold hover:border-black transition-colors inline-flex items-center gap-1.5"
                              >
                                <QrCode
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                <span>Verification Status</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PROOF & OFFICIAL QR CERTIFICATES */}
          {activeTab === 'certificates' && (
            <div className="space-y-5">
              <div className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-black">
                    Official Verification Certificates &amp; MoMo Receipts
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Once Admin reviews your MoMo payment proof, your official QR PDF certificate unlocks here automatically.
                  </p>
                </div>
                <span className="text-xs font-semibold text-neutral-700 tabular-nums shrink-0">
                  MoMo Merchant: {storeSettings.phone}
                </span>
              </div>

              {clientOrders.length === 0 ? (
                <div className="bg-white border border-neutral-200 rounded-xl p-10 text-center text-xs text-neutral-500">
                  No orders linked yet. Place an order or track an existing Order # under Orders &amp; Tracking.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {clientOrders.map((order) => {
                    const unlocked =
                      order.paymentStatus === 'verified' ||
                      Boolean(order.certificateAssignedAt);
                    return (
                      <div
                        key={order.orderNumber}
                        className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-black tabular-nums">
                              #{order.orderNumber}
                            </span>
                            {unlocked ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                <ShieldCheck
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                <span>PDF Assigned</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                                <Clock
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                <span>Pending Admin Review</span>
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-neutral-600 tabular-nums">
                            Code: {order.verificationCode} ·{' '}
                            {formatCurrency(order.totals.total)}
                          </p>
                          <p className="text-xs text-neutral-500">
                            {order.certificateAssignedAt
                              ? `Assigned ${order.certificateAssignedAt}`
                              : order.paymentProof
                                ? `Proof uploaded (${order.paymentProof.fileName}) — awaiting Admin sign-off.`
                                : 'Upload your MoMo screenshot in Orders & Tracking to expedite verification.'}
                          </p>
                        </div>

                        {unlocked ? (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              data-testid={`customer-cert-open-pdf-${order.orderNumber}`}
                              onClick={() =>
                                setSelectedCertOrderNumber(order.orderNumber)
                              }
                              className="flex-1 min-h-[40px] rounded-lg bg-black text-white px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-neutral-800"
                            >
                              <QrCode
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Preview Certificate</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void downloadPaymentVerificationPdf(
                                  order,
                                  storeSettings
                                )
                              }
                              className="min-h-[40px] rounded-lg border border-black bg-white text-black px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-black hover:text-white transition-colors"
                            >
                              <Download
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Download PDF</span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveTab('orders')}
                            className="min-h-[40px] rounded-lg border border-neutral-300 text-xs font-semibold hover:border-black transition-colors"
                          >
                            {order.paymentProof
                              ? 'Manage Uploaded Proof'
                              : 'Upload MoMo Payment Proof'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: INSTAGRAM-STYLE PRIVATE DIRECT CONCIERGE DM */}
          {activeTab === 'chat' && (
            <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden max-w-4xl">
              <div className="px-5 py-4 bg-black text-white flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={BRAND_LOGO}
                    alt="aBOKI' Concierge"
                    className="w-8 h-8 object-contain border border-neutral-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold truncate">
                      aBOKI&apos; Direct Concierge DM
                    </h2>
                    <p className="text-[11px] text-neutral-400 truncate">
                      Private thread · ID {account.id}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-neutral-300 shrink-0">
                  {socketStatus === 'connected' ? 'Connected Live' : 'Syncing...'}
                </span>
              </div>

              <div className="p-4 sm:p-5 space-y-3 h-[420px] overflow-y-auto bg-white">
                {chatMessages.length === 0 && (
                  <div className="border border-neutral-200 bg-neutral-50 rounded-xl p-4 space-y-1">
                    <p className="text-xs font-semibold text-black">
                      Private 1-on-1 Thread Ready
                    </p>
                    <p className="text-xs text-neutral-600">
                      Only you and aBOKI&apos; Admin Desk can view or reply inside this thread.
                    </p>
                  </div>
                )}
                {chatMessages.map((msg) => {
                  const isClient = msg.sender === 'customer';
                  return (
                    <div
                      key={msg.id}
                      data-testid={`customer-chat-msg-${msg.id}`}
                      className={`flex flex-col ${
                        isClient ? 'items-end' : 'items-start'
                      }`}
                    >
                      <span className="text-[11px] font-medium text-neutral-500 mb-1">
                        {msg.senderName} · {msg.createdAt}
                      </span>
                      <div
                        className={`max-w-[85%] px-4 py-2.5 rounded-xl text-sm border ${
                          isClient
                            ? 'bg-black text-white border-black'
                            : 'bg-neutral-50 text-black border-neutral-200'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>

              <form
                onSubmit={handleSendClientChat}
                className="p-4 border-t border-neutral-200 bg-neutral-50 flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  aria-label="Write a private direct message to Admin Desk"
                  data-testid="account-chat-input"
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  placeholder="Write a private DM to aBOKI' Admin Desk..."
                  className="flex-1 min-h-[42px] px-3.5 rounded-lg border border-neutral-300 bg-white text-sm focus:outline-none focus:border-black"
                />
                <button
                  type="submit"
                  data-testid="account-chat-send"
                  className="min-h-[42px] px-5 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-neutral-800 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Send DM</span>
                </button>
              </form>
            </div>
          )}

          {/* TAB 5: WISHLIST & PROFILE */}
          {activeTab === 'wishlist' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-4 bg-white border border-neutral-200 rounded-xl p-5 space-y-3 self-start">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-black" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-black">
                    Account Profile
                  </h2>
                </div>
                <dl className="space-y-2.5 text-xs pt-2 border-t border-neutral-100">
                  <div>
                    <dt className="text-neutral-500">Full Name</dt>
                    <dd className="font-semibold text-black mt-0.5">
                      {account.fullName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500">Email / Phone Number</dt>
                    <dd className="font-semibold text-black mt-0.5">
                      {account.contact}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500">Country</dt>
                    <dd className="font-semibold text-black mt-0.5">
                      {account.country}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500">Private Client ID</dt>
                    <dd className="font-mono text-[11px] text-neutral-700 mt-0.5">
                      {account.id}
                    </dd>
                  </div>
                </dl>
                <div className="pt-2 border-t border-neutral-100 flex items-center gap-2 text-[11px] text-neutral-500">
                  <ShieldCheck
                    className="w-3.5 h-3.5 text-black shrink-0"
                    aria-hidden="true"
                  />
                  <span>Active since {account.createdAt}</span>
                </div>
              </div>

              <div className="lg:col-span-8 bg-white border border-neutral-200 rounded-xl p-5 space-y-4">
                <h2 className="text-sm font-semibold text-black">
                  Saved Wishlist ({wishlistProducts.length})
                </h2>
                {wishlistProducts.length === 0 ? (
                  <p className="text-xs text-neutral-500 py-8 text-center">
                    Your saved footwear silhouettes will appear here.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {wishlistProducts.map((p) => (
                      <div
                        key={p.id}
                        className="border border-neutral-200 rounded-lg p-3 flex items-center gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectProduct(p)}
                          aria-label={`View ${p.name}`}
                          className="w-16 h-20 bg-neutral-100 rounded-md overflow-hidden shrink-0"
                        >
                          <img
                            src={p.image}
                            alt={p.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <div className="flex-1 min-w-0 space-y-1">
                          <p className="text-xs font-semibold text-black truncate">
                            {p.name}
                          </p>
                          <p className="text-xs font-bold text-black tabular-nums">
                            {formatCurrency(p.price)}
                          </p>
                          <button
                            type="button"
                            onClick={() => onQuickAdd(p, p.sizes[0] || 42)}
                            className="px-2.5 py-1 rounded-md bg-black text-white text-[11px] font-semibold"
                          >
                            Quick Add EU {p.sizes[0] || 42}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Live Floating Customer Notification Toast */}
      {latestToastNotification && (
        <div
          role="status"
          aria-live="polite"
          data-testid="customer-live-toast"
          className="fixed bottom-4 right-4 z-[65] w-[calc(100vw-2rem)] sm:w-96 bg-black text-white border border-neutral-700 rounded-xl shadow-2xl p-4 flex items-start gap-3"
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
                handleNotificationNavigate(latestToastNotification);
                onDismissToast();
              }}
              className="mt-2 text-[11px] font-semibold text-white underline underline-offset-4 hover:text-neutral-300"
            >
              View in Dashboard
            </button>
          </div>
          <button
            type="button"
            onClick={onDismissToast}
            aria-label="Dismiss notification toast"
            className="p-1 text-neutral-400 hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Customer Assigned Official QR PDF Viewer & Downloader */}
      <PaymentVerificationModal
        order={selectedCertOrder}
        storeSettings={storeSettings}
        mode="customer"
        onClose={() => setSelectedCertOrderNumber(null)}
        onOpenVerifyRoute={(code) => {
          setSelectedCertOrderNumber(null);
          onOpenVerifyRoute(code);
        }}
      />
    </section>
  );
}
