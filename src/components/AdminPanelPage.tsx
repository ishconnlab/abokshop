import {
  Bell,
  Check,
  Menu,
  MessageCircle,
  Package,
  Plus,
  ShieldCheck,
  UserPlus,
  Wifi,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AdminAccount,
  AdminAuthStatus,
  AdminNotification,
  ChatMessage,
  OrderReceipt,
  OrderStatus,
  Product,
  StoreSettings,
} from '../types/shop';
import { computeAdminMetrics } from '../utils/adminAnalytics';
import {
  requestNativeNotificationPermission,
  SocketConnectionStatus,
} from '../utils/realtimeClient';
import { PaymentVerificationModal } from './PaymentVerificationModal';
import { AdminCatalogView } from './admin/AdminCatalogView';
import { AdminChatsView } from './admin/AdminChatsView';
import { AdminCustomersView } from './admin/AdminCustomersView';
import { AdminOrderDetailModal } from './admin/AdminOrderDetailModal';
import { AdminOrdersView } from './admin/AdminOrdersView';
import { AdminOverviewView } from './admin/AdminOverviewView';
import { AdminSettingsView } from './admin/AdminSettingsView';
import { AdminSidebar, AdminTab } from './admin/AdminSidebar';

interface AdminPanelPageProps {
  adminUser: AdminAccount;
  adminAuthStatus: AdminAuthStatus;
  products: Product[];
  orders: OrderReceipt[];
  chatMessages: ChatMessage[];
  storeSettings: StoreSettings;
  notifications: AdminNotification[];
  socketStatus: SocketConnectionStatus;
  latestToastNotification: AdminNotification | null;
  onExitAdmin: () => void;
  onSignOutAdmin: () => void;
  onPreviewProduct?: (product: Product) => void;
  onUpdateOrderStatus: (orderNumber: string, status: OrderStatus) => void;
  onVerifyOrderPayment: (orderNumber: string) => void;
  onMarkWhatsappSent: (orderNumber: string) => void;
  onCreateManualOrder: (order: OrderReceipt) => Promise<OrderReceipt>;
  onDeleteOrder: (orderNumber: string) => void;
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onAdminSendChat: (threadId: string, text: string) => void;
  onUpdateSettings: (settings: StoreSettings) => Promise<void> | void;
  onToggleAdminRegistration: (enabled: boolean) => Promise<void> | void;
  onResetDemoData: () => void;
  onOpenVerifyRoute: (code: string) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onDismissToast: () => void;
}

const TAB_TITLES: Record<AdminTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Executive Overview',
    subtitle: 'Revenue velocity, verification pipeline, and catalog performance',
  },
  orders: {
    title: 'Orders & Verification',
    subtitle: 'Manage customer orders, verify MoMo/Card payments, and issue QR PDFs',
  },
  catalog: {
    title: 'Products & Inventory',
    subtitle: 'Create, edit, duplicate, and organize footwear in RWF',
  },
  customers: {
    title: 'Customers',
    subtitle: 'Client order history, spend totals, and concierge outreach',
  },
  chats: {
    title: 'Concierge Inbox',
    subtitle: 'Real-time storefront chat replies and WhatsApp follow-ups',
  },
  settings: {
    title: 'QR & Settings',
    subtitle: 'Verify issued PDF certificates and configure storefront contacts',
  },
};

export function AdminPanelPage({
  adminUser,
  adminAuthStatus,
  products,
  orders,
  chatMessages,
  storeSettings,
  notifications,
  socketStatus,
  latestToastNotification,
  onExitAdmin,
  onSignOutAdmin,
  onPreviewProduct,
  onUpdateOrderStatus,
  onVerifyOrderPayment,
  onMarkWhatsappSent,
  onCreateManualOrder,
  onDeleteOrder,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAdminSendChat,
  onUpdateSettings,
  onToggleAdminRegistration,
  onResetDemoData,
  onOpenVerifyRoute,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onDismissToast,
}: AdminPanelPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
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
  const [selectedReviewOrderNumber, setSelectedReviewOrderNumber] = useState<
    string | null
  >(null);
  const [orderSearchSeed, setOrderSearchSeed] = useState('');
  const notifContainerRef = useRef<HTMLDivElement | null>(null);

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

  const metrics = useMemo(
    () => computeAdminMetrics(orders, products, chatMessages),
    [orders, products, chatMessages]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const selectedCertOrder = useMemo(
    () => orders.find((o) => o.orderNumber === selectedCertOrderNumber) || null,
    [orders, selectedCertOrderNumber]
  );

  const selectedReviewOrder = useMemo(
    () => orders.find((o) => o.orderNumber === selectedReviewOrderNumber) || null,
    [orders, selectedReviewOrderNumber]
  );

  const activeMeta = TAB_TITLES[activeTab];

  const handleInspectCustomerOrders = (customerName: string) => {
    setOrderSearchSeed(customerName);
    setActiveTab('orders');
  };

  const handleNotificationNavigate = (notif: AdminNotification) => {
    onMarkNotificationRead(notif.id);
    setNotifOpen(false);
    if (notif.type === 'chat') {
      setActiveTab('chats');
    } else if (notif.type === 'account') {
      setActiveTab('customers');
    } else if (notif.orderNumber) {
      setActiveTab('orders');
      setSelectedReviewOrderNumber(notif.orderNumber);
    } else {
      setActiveTab('orders');
    }
  };

  const handleEnableNativeAlerts = async () => {
    const result = await requestNativeNotificationPermission();
    setNativePermission(result);
  };

  const renderNotifIcon = (type: AdminNotification['type']) => {
    if (type === 'chat') {
      return <MessageCircle className="w-4 h-4 text-black shrink-0" aria-hidden="true" />;
    }
    if (type === 'account') {
      return <UserPlus className="w-4 h-4 text-black shrink-0" aria-hidden="true" />;
    }
    if (type === 'payment' || type === 'proof_uploaded') {
      return <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />;
    }
    return <Package className="w-4 h-4 text-black shrink-0" aria-hidden="true" />;
  };

  return (
    <section
      aria-label="aBOKI' Shop Admin Console"
      className={`min-h-screen lg:h-screen lg:h-[100dvh] lg:overflow-hidden bg-[#F7F7F7] text-black flex transition-[padding] duration-200 ${
        sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[256px]'
      }`}
    >
      {/* Fixed Persistent Sidebar (Desktop) & Slide-Over Drawer (Mobile) */}
      <AdminSidebar
        adminUser={adminUser}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab !== 'orders') setOrderSearchSeed('');
          setActiveTab(tab);
        }}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileDrawerOpen}
        onCloseMobile={() => setMobileDrawerOpen(false)}
        onExitAdmin={onExitAdmin}
        onSignOutAdmin={onSignOutAdmin}
        counts={{
          pendingOrders: metrics.pendingOrdersCount,
          products: products.length,
          customers: metrics.uniqueCustomersCount,
          chats: metrics.customerMessageCount,
        }}
      />

      {/* Independently Scrollable Workspace Column */}
      <div
        data-testid="admin-main-scroll"
        className="flex-1 min-w-0 flex flex-col lg:h-screen lg:h-[100dvh] lg:overflow-y-auto overflow-x-hidden overscroll-contain"
      >
        {/* Clean Workspace Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-neutral-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              data-testid="admin-mobile-menu-btn"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open admin sidebar menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-neutral-200 text-black hover:border-black transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <nav aria-label="Workspace breadcrumb" className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-neutral-500 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className="hover:text-black transition-colors"
                >
                  aBOKI&apos; Suite
                </button>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-black truncate">
                  {activeMeta.title}
                </span>
              </div>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Live Socket Status */}
            <span
              data-testid="admin-socket-status"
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

            {/* Real-Time Notification Center */}
            <div ref={notifContainerRef} className="relative">
              <button
                type="button"
                data-testid="admin-notifications-btn"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label={`Notifications (${unreadCount} unread)`}
                aria-expanded={notifOpen}
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg border border-neutral-200 bg-white text-black hover:border-black transition-colors"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span
                    data-testid="admin-unread-badge"
                    className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-black text-white text-[10px] font-bold tabular-nums flex items-center justify-center"
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  data-testid="admin-notifications-panel"
                  className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[68px] sm:top-full sm:mt-2 sm:w-96 bg-white border border-neutral-200 rounded-xl shadow-2xl z-50 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-neutral-200 bg-neutral-50 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-black">
                        Live Admin Alerts
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        Real-time orders, client chats &amp; sign-ups
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-black hover:underline"
                      >
                        <Check className="w-3 h-3" aria-hidden="true" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>

                  {/* Mobile / Desktop OS Notification Opt-In Strip */}
                  <div className="px-4 py-2.5 border-b border-neutral-100 bg-white flex items-center justify-between gap-2">
                    <span className="text-[11px] text-neutral-600">
                      Desktop &amp; mobile push alerts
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
                          : 'Enable Device Alerts'}
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100">
                    {notifications.length === 0 ? (
                      <p className="py-8 px-4 text-center text-xs text-neutral-500">
                        No alerts yet. New customer orders and live chat messages appear here instantaneously.
                      </p>
                    ) : (
                      notifications.map((notif) => (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => handleNotificationNavigate(notif)}
                          className={`w-full text-left px-4 py-3 hover:bg-neutral-50 transition-colors flex items-start gap-3 ${
                            notif.read ? 'bg-white opacity-75' : 'bg-neutral-50/70'
                          }`}
                        >
                          <div className="mt-0.5">
                            {renderNotifIcon(notif.type)}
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

            {activeTab !== 'orders' && activeTab !== 'catalog' && (
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Manage Orders</span>
                <span className="sm:hidden">Orders</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main
          id="main-content"
          className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-black tracking-tight">
                {activeMeta.title}
              </h1>
              <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                {activeMeta.subtitle}
              </p>
            </div>
          </div>

          {activeTab === 'overview' && (
            <AdminOverviewView
              products={products}
              orders={orders}
              chatMessages={chatMessages}
              onSwitchTab={setActiveTab}
              onOpenReviewModal={(orderNumber) =>
                setSelectedReviewOrderNumber(orderNumber)
              }
              onOpenCertModal={(orderNumber) =>
                setSelectedCertOrderNumber(orderNumber)
              }
            />
          )}

          {activeTab === 'orders' && (
            <AdminOrdersView
              key={orderSearchSeed || 'orders-default'}
              orders={orders}
              products={products}
              initialSearch={orderSearchSeed}
              onUpdateOrderStatus={onUpdateOrderStatus}
              onVerifyOrderPayment={onVerifyOrderPayment}
              onCreateManualOrder={onCreateManualOrder}
              onDeleteOrder={onDeleteOrder}
              onOpenReviewModal={(orderNumber) =>
                setSelectedReviewOrderNumber(orderNumber)
              }
              onOpenCertModal={(orderNumber) =>
                setSelectedCertOrderNumber(orderNumber)
              }
            />
          )}

          {activeTab === 'catalog' && (
            <AdminCatalogView
              products={products}
              onAddProduct={onAddProduct}
              onUpdateProduct={onUpdateProduct}
              onDeleteProduct={onDeleteProduct}
              onPreviewProduct={onPreviewProduct}
              onResetDemoData={onResetDemoData}
            />
          )}

          {activeTab === 'customers' && (
            <AdminCustomersView
              orders={orders}
              onInspectCustomerOrders={handleInspectCustomerOrders}
            />
          )}

          {activeTab === 'chats' && (
            <AdminChatsView
              chatMessages={chatMessages}
              orders={orders}
              onAdminSendChat={onAdminSendChat}
            />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsView
              orders={orders}
              storeSettings={storeSettings}
              adminAuthStatus={adminAuthStatus}
              onUpdateSettings={onUpdateSettings}
              onToggleAdminRegistration={onToggleAdminRegistration}
              onResetDemoData={onResetDemoData}
              onOpenCertModal={(orderNumber) =>
                setSelectedCertOrderNumber(orderNumber)
              }
              onOpenVerifyRoute={onOpenVerifyRoute}
            />
          )}
        </main>
      </div>

      {/* Live Floating Notification Toast */}
      {latestToastNotification && (
        <div
          role="status"
          aria-live="polite"
          data-testid="admin-live-toast"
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
              Open in Workspace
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

      {/* Admin Order & MoMo Payment Proof Inspection Modal */}
      <AdminOrderDetailModal
        order={selectedReviewOrder}
        onClose={() => setSelectedReviewOrderNumber(null)}
        onUpdateOrderStatus={onUpdateOrderStatus}
        onVerifyOrderPayment={onVerifyOrderPayment}
        onOpenCertModal={(orderNumber) => setSelectedCertOrderNumber(orderNumber)}
      />

      {/* Payment Verification PDF & WhatsApp Dispatch Modal */}
      <PaymentVerificationModal
        order={selectedCertOrder}
        storeSettings={storeSettings}
        mode="admin"
        onClose={() => setSelectedCertOrderNumber(null)}
        onVerifyOrder={onVerifyOrderPayment}
        onAssignCertificate={onVerifyOrderPayment}
        onMarkWhatsappSent={onMarkWhatsappSent}
        onOpenVerifyRoute={(code) => {
          setSelectedCertOrderNumber(null);
          onOpenVerifyRoute(code);
        }}
      />
    </section>
  );
}
