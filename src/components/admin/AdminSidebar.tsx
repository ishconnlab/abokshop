import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Package,
  QrCode,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { BRAND_LOGO } from '../../data/catalog';

import { AdminAccount } from '../../types/shop';

export type AdminTab =
  | 'overview'
  | 'orders'
  | 'catalog'
  | 'customers'
  | 'chats'
  | 'settings';

interface AdminSidebarProps {
  adminUser: AdminAccount;
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onExitAdmin: () => void;
  onSignOutAdmin: () => void;
  counts: {
    pendingOrders: number;
    products: number;
    customers: number;
    chats: number;
  };
}

interface NavGroup {
  heading: string;
  items: {
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[];
}

export function AdminSidebar({
  adminUser,
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onExitAdmin,
  onSignOutAdmin,
  counts,
}: AdminSidebarProps) {
  const adminInitials =
    adminUser.fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'AD';
  const navGroups: NavGroup[] = [
    {
      heading: 'Commerce',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        {
          id: 'orders',
          label: 'Orders & PDF',
          icon: QrCode,
          badge: counts.pendingOrders > 0 ? counts.pendingOrders : undefined,
        },
        {
          id: 'catalog',
          label: 'Products',
          icon: Package,
          badge: counts.products,
        },
        {
          id: 'customers',
          label: 'Customers',
          icon: Users,
          badge: counts.customers,
        },
      ],
    },
    {
      heading: 'Operations',
      items: [
        {
          id: 'chats',
          label: 'Concierge Chat',
          icon: MessageCircle,
          badge: counts.chats,
        },
        { id: 'settings', label: 'QR & Settings', icon: Settings },
      ],
    },
  ];

  const renderSidebarBody = (isMobileDrawer: boolean) => {
    const compact = !isMobileDrawer && collapsed;
    return (
      <div className="flex flex-col h-full bg-[#0A0A0A] text-white select-none">
        {/* Brand Row */}
        <div
          className={`h-16 border-b border-neutral-800/90 flex items-center ${
            compact ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onSelectTab('overview');
              if (isMobileDrawer) onCloseMobile();
            }}
            className="flex items-center gap-3 min-w-0 text-left focus-visible:outline-2 focus-visible:outline-white"
          >
            <img
              src={BRAND_LOGO}
              alt="aBOKI' Shop"
              className="w-9 h-9 object-contain border border-neutral-700 bg-black shrink-0"
            />
            {!compact && (
              <span className="text-sm font-bold uppercase tracking-[0.18em] text-white whitespace-nowrap truncate">
                aBOKI&apos; Suite
              </span>
            )}
          </button>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close admin navigation"
              className="p-2 text-neutral-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex items-center justify-center w-7 h-7 border border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-600 transition-colors shrink-0"
            >
              {compact ? (
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label={isMobileDrawer ? 'Mobile admin navigation' : 'Admin sidebar navigation'}
          className="flex-1 overflow-y-auto px-3 py-5 space-y-6"
        >
          {navGroups.map((group) => (
            <div key={group.heading} className="space-y-1.5">
              {!compact && (
                <p className="px-3 text-[11px] font-semibold text-neutral-500 tracking-wide">
                  {group.heading}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={
                        isMobileDrawer
                          ? `mobile-admin-tab-${item.id}`
                          : `admin-tab-${item.id}`
                      }
                      aria-current={active ? 'page' : undefined}
                      title={compact ? item.label : undefined}
                      onClick={() => {
                        onSelectTab(item.id);
                        if (isMobileDrawer) onCloseMobile();
                      }}
                      className={`w-full flex items-center ${
                        compact ? 'justify-center px-2' : 'justify-between px-3'
                      } min-h-[42px] rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-black font-semibold'
                          : 'text-neutral-300 hover:bg-neutral-900 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-black' : 'text-neutral-400'
                          }`}
                          aria-hidden="true"
                        />
                        {!compact && <span className="truncate">{item.label}</span>}
                      </span>

                      {!compact && typeof item.badge === 'number' && (
                        <span
                          className={`text-[11px] tabular-nums font-semibold ${
                            active ? 'text-neutral-700' : 'text-neutral-500'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer Admin Info, Exit & Logout */}
        <div className="border-t border-neutral-800/90 p-3 space-y-2">
          {!compact && (
            <div className="flex items-center gap-3 px-2 py-1.5">
              <div className="w-8 h-8 rounded-lg bg-neutral-800 border border-neutral-700 flex items-center justify-center text-xs font-bold text-white shrink-0">
                {adminInitials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {adminUser.fullName}
                </p>
                <p className="text-[11px] text-neutral-300 truncate">
                  {adminUser.email}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onExitAdmin}
            aria-label="Back to Storefront"
            className={`w-full flex items-center ${
              compact ? 'justify-center px-2' : 'justify-center gap-2 px-3'
            } min-h-[40px] rounded-lg border border-neutral-700 text-xs font-semibold text-neutral-200 hover:bg-white hover:text-black hover:border-white transition-colors whitespace-nowrap`}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!compact && <span>Back to Storefront</span>}
          </button>

          <button
            type="button"
            data-testid="admin-signout-btn"
            onClick={onSignOutAdmin}
            aria-label="Sign Out of Admin Suite"
            className={`w-full flex items-center ${
              compact ? 'justify-center px-2' : 'justify-center gap-2 px-3'
            } min-h-[38px] rounded-lg text-xs font-semibold text-neutral-300 hover:text-white hover:bg-neutral-900 transition-colors whitespace-nowrap`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {!compact && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        data-testid="admin-fixed-sidebar"
        className={`hidden lg:block lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 h-screen h-[100dvh] overflow-hidden overscroll-contain border-r border-neutral-800 bg-[#0A0A0A] transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile / Tablet Slide-Over Sidebar Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[80] lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation drawer"
        >
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-2xl">
            {renderSidebarBody(true)}
          </div>
        </div>
      )}
    </>
  );
}
