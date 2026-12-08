import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Image as ImageIcon,
  Plus,
  QrCode,
  Search,
  Trash2,
  Truck,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { EU_SIZES } from '../../data/catalog';
import {
  OrderReceipt,
  OrderStatus,
  PaymentMethod,
  Product,
} from '../../types/shop';
import { buildOrdersCsv } from '../../utils/adminAnalytics';
import {
  calculateCartTotals,
  createOrderNumber,
  createVerificationCode,
  formatCurrency,
} from '../../utils/shopLogic';

interface AdminOrdersViewProps {
  orders: OrderReceipt[];
  products: Product[];
  initialSearch?: string;
  onUpdateOrderStatus: (orderNumber: string, status: OrderStatus) => void;
  onVerifyOrderPayment: (orderNumber: string) => void;
  onCreateManualOrder: (order: OrderReceipt) => Promise<OrderReceipt>;
  onDeleteOrder: (orderNumber: string) => void;
  onOpenReviewModal: (orderNumber: string) => void;
  onOpenCertModal: (orderNumber: string) => void;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_verification: 'Pending',
  payment_verified: 'Verified',
  dispatched: 'Dispatched',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

function PaymentStatusIndicator({
  isVerified,
  hasProof,
  whatsappSentAt,
}: {
  isVerified: boolean;
  hasProof: boolean;
  whatsappSentAt?: string;
}) {
  return (
    <div className="flex flex-col gap-1 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        {isVerified ? (
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Verified · PDF Sent</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Pending Review</span>
          </span>
        )}
        {whatsappSentAt && (
          <span className="text-[11px] text-neutral-500 tabular-nums">
            · WA {whatsappSentAt}
          </span>
        )}
      </div>
      <span
        className={`inline-flex items-center gap-1 text-[10px] font-medium ${
          hasProof ? 'text-emerald-700' : 'text-neutral-500'
        }`}
      >
        <ImageIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{hasProof ? 'MoMo Proof Attached' : 'No Proof Uploaded'}</span>
      </span>
    </div>
  );
}

export function AdminOrdersView({
  orders,
  products,
  initialSearch = '',
  onUpdateOrderStatus,
  onVerifyOrderPayment,
  onCreateManualOrder,
  onDeleteOrder,
  onOpenReviewModal,
  onOpenCertModal,
}: AdminOrdersViewProps) {
  const [orderSearch, setOrderSearch] = useState(initialSearch);
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [confirmDeleteOrder, setConfirmDeleteOrder] = useState<string | null>(
    null
  );

  // Direct walk-in / WhatsApp order creator
  const [manualOpen, setManualOpen] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('+250 ');
  const [manualEmail, setManualEmail] = useState('');
  const [manualCity, setManualCity] = useState('Kigali');
  const [manualAddress, setManualAddress] = useState('');
  const [manualMethod, setManualMethod] = useState<PaymentMethod>('momo');
  const [manualProductId, setManualProductId] = useState(products[0]?.id || '');
  const [manualSize, setManualSize] = useState<number>(42);
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.verificationCode.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        o.customer.city.toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderFilter]);

  const handleExportCsv = () => {
    const csv = buildOrdersCsv(filteredOrders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'aboki-shop-orders.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSubmitManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (manualSubmitting) return;
    const chosenProduct =
      products.find((p) => p.id === manualProductId) || products[0];
    if (!chosenProduct || !manualName.trim() || !manualPhone.trim()) return;

    const orderNum = createOrderNumber(Date.now());
    const verCode = createVerificationCode(orderNum);
    const validSize = chosenProduct.sizes.includes(manualSize)
      ? manualSize
      : chosenProduct.sizes[0] || 42;
    const items = [{ product: chosenProduct, size: validSize, quantity: 1 }];
    const totals = calculateCartTotals(items, '');

    const created: OrderReceipt = {
      orderNumber: orderNum,
      verificationCode: verCode,
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      status: 'payment_verified',
      paymentStatus: 'verified',
      verifiedAt: new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      verifiedBy: "aBOKI' Admin Desk",
      customer: {
        fullName: manualName.trim(),
        email: manualEmail.trim() || 'client@abokishop.com',
        phone: manualPhone.trim(),
        address: manualAddress.trim() || 'Concierge Pickup / Courier',
        city: manualCity.trim() || 'Kigali',
        country: 'Rwanda',
        postalCode: '00250',
        paymentMethod: manualMethod,
        momoNumber: manualMethod === 'momo' ? manualPhone.trim() : '',
        cardLastFour: manualMethod === 'card' ? '8840' : '',
        notes: 'Issued via Admin Suite',
      },
      items,
      totals,
    };

    setManualError(null);
    setManualSubmitting(true);
    try {
      const saved = await onCreateManualOrder(created);
      setManualOpen(false);
      setManualName('');
      setManualAddress('');
      setManualEmail('');
      onOpenCertModal(saved.orderNumber);
    } catch (error) {
      setManualError(
        error instanceof Error ? error.message : 'Unable to save this order.'
      );
    } finally {
      setManualSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-neutral-200 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg overflow-x-auto no-scrollbar">
          {(
            [
              'all',
              'pending_verification',
              'payment_verified',
              'dispatched',
              'delivered',
            ] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setOrderFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                orderFilter === st
                  ? 'bg-white text-black shadow-xs font-semibold'
                  : 'text-neutral-600 hover:text-black'
              }`}
            >
              {st === 'all' ? 'All Orders' : STATUS_LABELS[st]}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 min-w-0">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search orders by order number, customer name, phone, or city"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search order #, buyer, phone..."
              className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-neutral-300 bg-white text-xs sm:text-sm text-black focus:outline-none focus:border-black"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-neutral-300 bg-white text-black text-xs font-semibold hover:border-black transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setManualOpen((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Order</span>
          </button>
        </div>
      </div>

      {/* Collapsible Manual Order Creator */}
      {manualOpen && (
        <form
          onSubmit={handleSubmitManualOrder}
          className="bg-white border border-black rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-3 border-b border-neutral-200 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-black">
                Issue Direct Walk-In / WhatsApp Order
              </h2>
              <p className="text-xs text-neutral-500">
                Automatically marks verified and opens the QR PDF certificate
              </p>
            </div>
            <button
              type="button"
              disabled={manualSubmitting}
              onClick={() => setManualOpen(false)}
              className="text-xs font-semibold text-neutral-600 hover:text-black underline"
            >
              Cancel
            </button>
          </div>
          {manualError && (
            <p role="alert" className="text-sm font-medium text-red-700">
              {manualError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              aria-label="Customer full name"
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="Customer Full Name *"
              className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
            />
            <input
              type="tel"
              required
              aria-label="Customer WhatsApp phone number"
              value={manualPhone}
              onChange={(e) => setManualPhone(e.target.value)}
              placeholder="WhatsApp (+250...) *"
              className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
            />
            <input
              type="email"
              aria-label="Customer email"
              value={manualEmail}
              onChange={(e) => setManualEmail(e.target.value)}
              placeholder="Email (optional)"
              className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
            />
            <input
              type="text"
              aria-label="Customer city"
              value={manualCity}
              onChange={(e) => setManualCity(e.target.value)}
              placeholder="City"
              className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
            />
            <input
              type="text"
              aria-label="Street or pickup address"
              value={manualAddress}
              onChange={(e) => setManualAddress(e.target.value)}
              placeholder="Street / Pickup Address"
              className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm sm:col-span-2"
            />
            <select
              aria-label="Footwear model"
              value={manualProductId}
              onChange={(e) => setManualProductId(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatCurrency(p.price)}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="EU footwear size"
                value={manualSize}
                onChange={(e) => setManualSize(Number(e.target.value))}
                className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
              >
                {EU_SIZES.map((s) => (
                  <option key={s} value={s}>
                    EU {s}
                  </option>
                ))}
              </select>
              <select
                aria-label="Payment method"
                value={manualMethod}
                onChange={(e) =>
                  setManualMethod(e.target.value as PaymentMethod)
                }
                className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
              >
                <option value="momo">MoMo</option>
                <option value="card">Card</option>
                <option value="cod">COD</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={manualSubmitting}
            className="w-full sm:w-auto rounded-lg bg-black text-white px-5 py-2.5 min-h-[42px] text-xs font-semibold hover:bg-neutral-800 transition-colors"
          >
            {manualSubmitting
              ? 'Saving Order...'
              : 'Create Order & Issue PDF Certificate'}
          </button>
        </form>
      )}

      {/* High-Density Orders Table (Desktop) & Responsive Cards (Mobile) */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-black">
              No matching orders
            </p>
            <p className="text-xs text-neutral-500">
              Try clearing your status filter or search query, or create a new direct order.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/80 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Order &amp; Code</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Merchandise</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Fulfillment</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-xs">
                  {filteredOrders.map((order) => {
                    const isVerified = order.paymentStatus === 'verified';
                    const hasProof = Boolean(order.paymentProof?.url);
                    const confirmingOrderDelete =
                      confirmDeleteOrder === order.orderNumber;
                    return (
                      <tr
                        key={order.orderNumber}
                        data-testid={`admin-order-${order.orderNumber}`}
                        className="hover:bg-neutral-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <p className="font-bold text-black tabular-nums">
                            #{order.orderNumber}
                          </p>
                          <p className="text-[11px] text-neutral-500 tabular-nums">
                            {order.verificationCode}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 max-w-[200px]">
                          <p className="font-semibold text-black truncate">
                            {order.customer.fullName}
                          </p>
                          <p className="text-[11px] text-neutral-500 truncate">
                            {order.customer.phone} · {order.customer.city}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 max-w-[240px]">
                          <p className="text-neutral-700 truncate">
                            {order.items
                              .map(
                                (i) =>
                                  `${i.product.name} (EU ${i.size} × ${i.quantity})`
                              )
                              .join(', ')}
                          </p>
                          <p className="text-[11px] text-neutral-600 tabular-nums">
                            {order.createdAt} · {order.customer.paymentMethod.toUpperCase()}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <PaymentStatusIndicator
                            isVerified={isVerified}
                            hasProof={hasProof}
                            whatsappSentAt={order.whatsappSentAt}
                          />
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <select
                            aria-label={`Order status for ${order.orderNumber}`}
                            value={order.status}
                            onChange={(e) =>
                              onUpdateOrderStatus(
                                order.orderNumber,
                                e.target.value as OrderStatus
                              )
                            }
                            className="h-8 px-2.5 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-black focus:outline-none focus:border-black"
                          >
                            {Object.entries(STATUS_LABELS).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-black tabular-nums whitespace-nowrap">
                          {formatCurrency(order.totals.total)}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              data-testid={`review-order-${order.orderNumber}`}
                              onClick={() => onOpenReviewModal(order.orderNumber)}
                              className="h-8 px-2.5 rounded-lg border border-neutral-300 bg-white text-black text-[11px] font-semibold inline-flex items-center gap-1 hover:border-black transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Review</span>
                            </button>
                            {!isVerified && (
                              <button
                                type="button"
                                onClick={() =>
                                  onVerifyOrderPayment(order.orderNumber)
                                }
                                className="h-8 px-2.5 rounded-lg border border-black text-black text-[11px] font-semibold hover:bg-black hover:text-white transition-colors"
                              >
                                Assign PDF
                              </button>
                            )}
                            <button
                              type="button"
                              data-testid={`open-cert-${order.orderNumber}`}
                              onClick={() => onOpenCertModal(order.orderNumber)}
                              className="h-8 px-2.5 rounded-lg bg-black text-white text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-neutral-800 transition-colors"
                            >
                              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>PDF / WA</span>
                            </button>
                            {confirmingOrderDelete ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteOrder(order.orderNumber);
                                    setConfirmDeleteOrder(null);
                                  }}
                                  className="h-8 px-2 rounded-lg bg-red-600 text-white text-[11px] font-semibold"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteOrder(null)}
                                  className="h-8 px-2 rounded-lg border border-neutral-300 text-[11px] font-semibold"
                                >
                                  Keep
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteOrder(order.orderNumber)
                                }
                                aria-label={`Delete order ${order.orderNumber}`}
                                className="h-8 w-8 rounded-lg border border-neutral-200 inline-flex items-center justify-center text-neutral-500 hover:text-red-600 hover:border-red-300 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Order Cards */}
            <div className="lg:hidden divide-y divide-neutral-200">
              {filteredOrders.map((order) => {
                const isVerified = order.paymentStatus === 'verified';
                const hasProof = Boolean(order.paymentProof?.url);
                const confirmingOrderDelete =
                  confirmDeleteOrder === order.orderNumber;
                return (
                  <div
                    key={order.orderNumber}
                    data-testid={`mobile-admin-order-${order.orderNumber}`}
                    className="p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-black tabular-nums">
                            #{order.orderNumber}
                          </span>
                          <span className="text-[11px] text-neutral-500 tabular-nums">
                            {order.verificationCode}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-black mt-0.5 break-words">
                          {order.customer.fullName}{' '}
                          <span className="font-normal text-neutral-500">
                            · {order.customer.phone}
                          </span>
                        </p>
                      </div>
                      <span className="text-sm font-bold text-black tabular-nums shrink-0">
                        {formatCurrency(order.totals.total)}
                      </span>
                    </div>

                    <p className="text-xs text-neutral-600 break-words">
                      {order.items
                        .map(
                          (i) => `${i.product.name} (EU ${i.size} × ${i.quantity})`
                        )
                        .join(' | ')}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <PaymentStatusIndicator
                        isVerified={isVerified}
                        hasProof={hasProof}
                        whatsappSentAt={order.whatsappSentAt}
                      />
                      <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500">
                        {order.status === 'cancelled' ? (
                          <XCircle className="w-3 h-3 text-red-600" aria-hidden="true" />
                        ) : (
                          <Truck className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>{STATUS_LABELS[order.status]}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-1">
                      <select
                        aria-label={`Mobile order status for ${order.orderNumber}`}
                        value={order.status}
                        onChange={(e) =>
                          onUpdateOrderStatus(
                            order.orderNumber,
                            e.target.value as OrderStatus
                          )
                        }
                        className="col-span-2 sm:w-auto min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-xs font-semibold"
                      >
                        {Object.entries(STATUS_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => onOpenReviewModal(order.orderNumber)}
                        className="min-h-[40px] px-3 rounded-lg border border-neutral-300 text-black text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:border-black transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Review Order</span>
                      </button>

                      {!isVerified && (
                        <button
                          type="button"
                          onClick={() => onVerifyOrderPayment(order.orderNumber)}
                          className="min-h-[40px] px-3 rounded-lg border border-black text-black text-xs font-semibold hover:bg-black hover:text-white transition-colors"
                        >
                          Assign PDF
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenCertModal(order.orderNumber)}
                        className="min-h-[40px] px-3 rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PDF / WA</span>
                      </button>

                      {confirmingOrderDelete ? (
                        <div className="col-span-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteOrder(order.orderNumber);
                              setConfirmDeleteOrder(null);
                            }}
                            className="flex-1 min-h-[40px] rounded-lg bg-red-600 text-white text-xs font-semibold"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteOrder(null)}
                            className="flex-1 min-h-[40px] rounded-lg border border-neutral-300 text-xs font-semibold"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteOrder(order.orderNumber)}
                          aria-label={`Delete order ${order.orderNumber}`}
                          className="min-h-[40px] px-3 rounded-lg border border-neutral-200 text-neutral-600 hover:text-red-600 inline-flex items-center justify-center gap-1 text-xs font-semibold"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
