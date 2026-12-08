import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Eye,
  MessageCircle,
  Package,
  QrCode,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ChatMessage, OrderReceipt, OrderStatus, Product } from '../../types/shop';
import {
  buildRevenueSeries,
  computeAdminMetrics,
  computeCategoryMix,
} from '../../utils/adminAnalytics';
import { formatCurrency } from '../../utils/shopLogic';
import { AdminTab } from './AdminSidebar';

interface AdminOverviewViewProps {
  products: Product[];
  orders: OrderReceipt[];
  chatMessages: ChatMessage[];
  onSwitchTab: (tab: AdminTab) => void;
  onOpenReviewModal?: (orderNumber: string) => void;
  onOpenCertModal: (orderNumber: string) => void;
}

function StatusBadge({ status, paymentVerified }: { status: OrderStatus; paymentVerified: boolean }) {
  if (status === 'cancelled') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Cancelled</span>
      </span>
    );
  }
  if (status === 'delivered' || status === 'dispatched') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-900">
        <Truck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status === 'delivered' ? 'Delivered' : 'Dispatched'}</span>
      </span>
    );
  }
  if (paymentVerified) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Verified</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Pending</span>
    </span>
  );
}

export function AdminOverviewView({
  products,
  orders,
  chatMessages,
  onSwitchTab,
  onOpenReviewModal,
  onOpenCertModal,
}: AdminOverviewViewProps) {
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);

  const metrics = useMemo(
    () => computeAdminMetrics(orders, products, chatMessages),
    [orders, products, chatMessages]
  );

  const revenueSeries = useMemo(() => buildRevenueSeries(orders), [orders]);
  const categoryMix = useMemo(() => computeCategoryMix(orders), [orders]);
  const maxSeriesAmount = useMemo(
    () => Math.max(100000, ...revenueSeries.map((pt) => pt.amount)),
    [revenueSeries]
  );

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);
  const recentMessages = useMemo(() => chatMessages.slice(-3).reverse(), [chatMessages]);

  const activePoint =
    hoveredBarIndex !== null && revenueSeries[hoveredBarIndex]
      ? revenueSeries[hoveredBarIndex]
      : revenueSeries[revenueSeries.length - 1] || null;

  return (
    <div className="space-y-6">
      {/* Executive KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-neutral-500">
              Gross Revenue
            </span>
            <ShieldCheck className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-black tabular-nums tracking-tight">
            {formatCurrency(metrics.grossRevenue)}
          </p>
          <p className="text-xs text-neutral-500 tabular-nums">
            {formatCurrency(metrics.verifiedRevenue)} verified · {formatCurrency(metrics.pendingRevenue)} pending
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-neutral-500">
              Orders &amp; Verification
            </span>
            <QrCode className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-black tabular-nums tracking-tight">
            {metrics.verifiedOrdersCount} / {metrics.totalOrders}
          </p>
          <p className="text-xs text-neutral-500 tabular-nums">
            {metrics.pendingOrdersCount} awaiting verification · {metrics.dispatchedOrDeliveredCount} shipped
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-neutral-500">
              Average Order Value
            </span>
            <ArrowUpRight className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-black tabular-nums tracking-tight">
            {formatCurrency(metrics.averageOrderValue)}
          </p>
          <p className="text-xs text-neutral-500 tabular-nums">
            Across {metrics.uniqueCustomersCount} active customers
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-neutral-500">
              Catalog Inventory
            </span>
            <Package className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-black tabular-nums tracking-tight">
            {metrics.catalogCount} SKUs
          </p>
          <p className="text-xs text-neutral-500 tabular-nums">
            {metrics.discountedCount} active markdowns · EU 36–46
          </p>
        </div>
      </div>

      {/* Middle Row: Order Revenue SVG Chart + Category Revenue Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white border border-neutral-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 pb-4">
            <div>
              <h2 className="text-sm font-semibold text-black">
                Order Revenue Volume
              </h2>
              <p className="text-xs text-neutral-500">
                Recent order totals in RWF by verification status
              </p>
            </div>

            {activePoint && (
              <div className="text-left sm:text-right">
                <p className="text-xs font-medium text-neutral-500 tabular-nums">
                  {activePoint.label} · {activePoint.sublabel}
                </p>
                <p className="text-sm font-bold text-black tabular-nums">
                  {formatCurrency(activePoint.amount)} ·{' '}
                  <span
                    className={
                      activePoint.verified ? 'text-emerald-700' : 'text-amber-700'
                    }
                  >
                    {activePoint.verified ? 'Verified' : 'Pending'}
                  </span>
                </p>
              </div>
            )}
          </div>

          {revenueSeries.length === 0 ? (
            <div className="py-12 text-center text-xs text-neutral-500">
              No active orders recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-full h-52 flex items-end gap-2 sm:gap-4 pt-4 pb-1 px-1 border-b border-neutral-200">
                {revenueSeries.map((pt, idx) => {
                  const pct = Math.max(12, Math.round((pt.amount / maxSeriesAmount) * 100));
                  const isActive = hoveredBarIndex === idx;
                  return (
                    <button
                      key={pt.label}
                      type="button"
                      onMouseEnter={() => setHoveredBarIndex(idx)}
                      onFocus={() => setHoveredBarIndex(idx)}
                      onMouseLeave={() => setHoveredBarIndex(null)}
                      aria-label={`${pt.label} ${pt.sublabel} ${formatCurrency(pt.amount)}`}
                      className="flex-1 h-full flex flex-col justify-end items-center gap-1.5 group focus:outline-none"
                    >
                      <span className="text-[10px] font-medium text-neutral-500 tabular-nums hidden sm:block">
                        {Math.round(pt.amount / 1000)}k
                      </span>
                      <div
                        style={{ height: `${pct}%` }}
                        className={`w-full max-w-[54px] rounded-t-md transition-all duration-150 ${
                          pt.verified
                            ? isActive
                              ? 'bg-neutral-700'
                              : 'bg-black'
                            : isActive
                              ? 'bg-neutral-400 border border-black'
                              : 'bg-neutral-200 border border-neutral-400'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 px-1">
                {revenueSeries.map((pt) => (
                  <div
                    key={pt.label}
                    className="flex-1 text-center min-w-0"
                  >
                    <p className="text-[11px] font-semibold text-black tabular-nums truncate">
                      {pt.label}
                    </p>
                    <p className="text-[10px] text-neutral-500 truncate">
                      {pt.sublabel}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-neutral-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-black inline-block" />
                  <span>Payment Verified</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-neutral-200 border border-neutral-400 inline-block" />
                  <span>Pending Verification</span>
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-neutral-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
            <div>
              <h2 className="text-sm font-semibold text-black">
                Category Revenue Mix
              </h2>
              <p className="text-xs text-neutral-500">
                Share of merchandise sold
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSwitchTab('catalog')}
              className="text-xs font-semibold text-black underline underline-offset-4 hover:text-neutral-600 whitespace-nowrap"
            >
              Catalog
            </button>
          </div>

          <div className="space-y-4 flex-1">
            {categoryMix.length === 0 ? (
              <p className="text-xs text-neutral-500 py-8 text-center">
                No category sales data available.
              </p>
            ) : (
              categoryMix.map((cat) => (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-black">
                      {cat.label}{' '}
                      <span className="font-normal text-neutral-500 tabular-nums">
                        · {cat.units} {cat.units === 1 ? 'pair' : 'pairs'}
                      </span>
                    </span>
                    <span className="font-semibold text-black tabular-nums whitespace-nowrap">
                      {formatCurrency(cat.revenue)} ({cat.sharePercent}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-neutral-100 overflow-hidden">
                    <div
                      className="h-full bg-black rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(4, cat.sharePercent)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: High-Density Recent Orders + Live Concierge Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white border border-neutral-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-black">
                Recent Orders
              </h2>
              <p className="text-xs text-neutral-500">
                Verify payments or issue official QR certificates
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSwitchTab('orders')}
              className="px-3.5 py-1.5 rounded-lg border border-neutral-300 text-xs font-semibold text-black hover:border-black transition-colors whitespace-nowrap shrink-0"
            >
              View All Orders
            </button>
          </div>

          {recentOrders.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500">
              No orders recorded yet.
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                      <th className="py-2.5 px-4">Order</th>
                      <th className="py-2.5 px-4">Customer</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Total</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 text-xs">
                    {recentOrders.map((order) => (
                      <tr
                        key={order.orderNumber}
                        className="hover:bg-neutral-50 transition-colors"
                      >
                        <td className="py-3 px-4 font-semibold text-black tabular-nums whitespace-nowrap">
                          #{order.orderNumber}
                        </td>
                        <td className="py-3 px-4 min-w-0">
                          <p className="font-medium text-black truncate">
                            {order.customer.fullName}
                          </p>
                          <p className="text-[11px] text-neutral-500 truncate">
                            {order.customer.city} · {order.items.length} item(s)
                          </p>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusBadge
                            status={order.status}
                            paymentVerified={order.paymentStatus === 'verified'}
                          />
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-black tabular-nums whitespace-nowrap">
                          {formatCurrency(order.totals.total)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {onOpenReviewModal && (
                              <button
                                type="button"
                                onClick={() => onOpenReviewModal(order.orderNumber)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white text-black text-[11px] font-semibold hover:border-black transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Review</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenCertModal(order.orderNumber)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black text-white text-[11px] font-semibold hover:bg-neutral-800 transition-colors"
                            >
                              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>PDF / WA</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Compact List */}
              <div className="md:hidden divide-y divide-neutral-100">
                {recentOrders.map((order) => (
                  <div key={order.orderNumber} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-black tabular-nums">
                        #{order.orderNumber}
                      </span>
                      <StatusBadge
                        status={order.status}
                        paymentVerified={order.paymentStatus === 'verified'}
                      />
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-neutral-700 truncate">
                        {order.customer.fullName}
                      </span>
                      <span className="text-xs font-bold text-black tabular-nums shrink-0">
                        {formatCurrency(order.totals.total)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {onOpenReviewModal && (
                        <button
                          type="button"
                          onClick={() => onOpenReviewModal(order.orderNumber)}
                          className="flex-1 min-h-[38px] rounded-lg border border-neutral-300 bg-white text-black text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Review Proof</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenCertModal(order.orderNumber)}
                        className="flex-1 min-h-[38px] rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PDF / WA</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-neutral-200 rounded-xl flex flex-col justify-between">
          <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-neutral-500" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-black">
                Concierge Feed
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onSwitchTab('chats')}
              className="text-xs font-semibold text-black underline underline-offset-4 hover:text-neutral-600"
            >
              Open Inbox
            </button>
          </div>

          <div className="p-4 space-y-3 flex-1">
            {recentMessages.length === 0 ? (
              <p className="text-xs text-neutral-500 py-6 text-center">
                No concierge messages yet.
              </p>
            ) : (
              recentMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="p-3 rounded-lg bg-neutral-50 border border-neutral-200/80 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-black truncate">
                      {msg.senderName}
                    </span>
                    <span className="text-neutral-500 tabular-nums shrink-0">
                      {msg.createdAt}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-700 line-clamp-2">
                    {msg.text}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
