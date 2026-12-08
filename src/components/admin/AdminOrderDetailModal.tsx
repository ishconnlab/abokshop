import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  QrCode,
  ShieldCheck,
  Smartphone,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { OrderReceipt, OrderStatus } from '../../types/shop';
import {
  buildWhatsAppSendHref,
  formatCurrency,
  isSafeProofImageUrl,
} from '../../utils/shopLogic';

interface AdminOrderDetailModalProps {
  order: OrderReceipt | null;
  onClose: () => void;
  onUpdateOrderStatus: (orderNumber: string, status: OrderStatus) => void;
  onVerifyOrderPayment: (orderNumber: string) => void;
  onOpenCertModal: (orderNumber: string) => void;
}

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'pending_verification', label: 'Pending Review' },
  { value: 'payment_verified', label: 'Payment Verified' },
  { value: 'dispatched', label: 'Dispatched' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function AdminOrderDetailModal({
  order,
  onClose,
  onUpdateOrderStatus,
  onVerifyOrderPayment,
  onOpenCertModal,
}: AdminOrderDetailModalProps) {
  const [zoomedProof, setZoomedProof] = useState(false);

  useEffect(() => {
    if (!order) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const isVerified = order.paymentStatus === 'verified';
  const hasAssignedCert = Boolean(order.certificateAssignedAt || isVerified);
  const hasSafeProof = Boolean(
    order.paymentProof && isSafeProofImageUrl(order.paymentProof.url)
  );

  return (
    <div
      className="fixed inset-0 z-[92] flex items-center justify-center p-0 sm:p-4 lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-order-review-heading"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        data-testid={`admin-review-modal-${order.orderNumber}`}
        className="relative z-10 bg-white text-black w-full max-w-4xl h-full sm:h-auto sm:max-h-[92vh] overflow-y-auto rounded-none sm:rounded-2xl border border-neutral-200 shadow-2xl flex flex-col"
      >
        {/* Top Sticky Header */}
        <div className="px-4 sm:px-6 h-16 border-b border-neutral-200 flex items-center justify-between gap-3 sticky top-0 bg-white z-20 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-black shrink-0" aria-hidden="true" />
              <h2
                id="admin-order-review-heading"
                className="text-sm sm:text-base font-bold text-black truncate tabular-nums"
              >
                Order Inspection · #{order.orderNumber}
              </h2>
            </div>
            <p className="text-[11px] text-neutral-500 tabular-nums truncate">
              Verification Code: {order.verificationCode} · Placed {order.createdAt}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order review modal"
            className="w-10 h-10 rounded-lg border border-neutral-200 inline-flex items-center justify-center hover:border-black transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Review Body */}
        <div className="p-4 sm:p-6 space-y-6">
          {/* Status Banner */}
          <div
            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              hasAssignedCert
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-amber-50 border-amber-200'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {hasAssignedCert ? (
                <CheckCircle2
                  className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ) : (
                <Clock
                  className="w-5 h-5 text-amber-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div>
                <p className="text-xs font-bold text-black">
                  {hasAssignedCert
                    ? 'Payment Verified & Official QR PDF Assigned to Customer'
                    : 'Pending Admin Inspection Before Confirming Status or Issuing PDF'}
                </p>
                <p className="text-[11px] text-neutral-600 mt-0.5">
                  {hasAssignedCert
                    ? `Assigned ${order.certificateAssignedAt || order.verifiedAt || 'Confirmed'} by ${
                        order.certificateAssignedBy || order.verifiedBy || "aBOKI' Admin Desk"
                      }`
                    : 'Inspect the buyer contact details, itemized footwear, and uploaded MoMo receipt screenshot below before approving.'}
                </p>
              </div>
            </div>

            {!hasAssignedCert && (
              <button
                type="button"
                data-testid="review-approve-assign-btn"
                onClick={() => onVerifyOrderPayment(order.orderNumber)}
                className="px-4 py-2.5 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
              >
                Approve Payment &amp; Assign QR PDF
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Column: Customer & Merchandise */}
            <div className="lg:col-span-7 space-y-4">
              <div className="border border-neutral-200 rounded-xl p-4 space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  Customer &amp; Delivery Destination
                </p>
                <div className="flex items-start gap-2.5 text-xs">
                  <User className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-black">{order.customer.fullName}</p>
                    <p className="text-neutral-600">{order.customer.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 text-xs">
                  <Phone className="w-4 h-4 text-neutral-500 shrink-0" aria-hidden="true" />
                  <span className="text-neutral-800 tabular-nums">
                    {order.customer.phone}
                  </span>
                  <a
                    href={buildWhatsAppSendHref(
                      order.customer.phone,
                      `Hello ${order.customer.fullName}, regarding your aBOKI' Shop Order #${order.orderNumber}`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-black underline underline-offset-4 ml-auto"
                  >
                    <span>WhatsApp</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
                <div className="flex items-start gap-2.5 text-xs">
                  <MapPin className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="text-neutral-700">
                    {order.customer.address}, {order.customer.city},{' '}
                    {order.customer.country} {order.customer.postalCode}
                  </span>
                </div>
                {order.customer.notes && (
                  <p className="text-[11px] text-neutral-600 bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2">
                    Note: {order.customer.notes}
                  </p>
                )}
              </div>

              <div className="border border-neutral-200 rounded-xl p-4 space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  Itemized Footwear ({order.totals.itemCount})
                </p>
                <div className="divide-y divide-neutral-100">
                  {order.items.map((item) => (
                    <div
                      key={`${item.product.id}-${item.size}`}
                      className="py-2.5 flex items-center gap-3 text-xs"
                    >
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 object-cover rounded-lg border border-neutral-200 bg-neutral-50 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-black truncate">
                          {item.product.name}
                        </p>
                        <p className="text-[11px] text-neutral-500 tabular-nums">
                          EU {item.size} · Qty {item.quantity} · {item.product.colorway}
                        </p>
                      </div>
                      <span className="font-bold text-black tabular-nums shrink-0">
                        {formatCurrency(item.product.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-neutral-200 pt-2.5 space-y-1 text-xs tabular-nums">
                  <div className="flex justify-between text-neutral-600">
                    <span>Subtotal</span>
                    <span>{formatCurrency(order.totals.subtotal)}</span>
                  </div>
                  {order.totals.discount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span>Promo Discount</span>
                      <span>−{formatCurrency(order.totals.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-neutral-600">
                    <span>Courier Shipping</span>
                    <span>
                      {order.totals.shipping === 0
                        ? 'Complimentary'
                        : formatCurrency(order.totals.shipping)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-black pt-1.5 border-t border-black">
                    <span>Total Amount</span>
                    <span>{formatCurrency(order.totals.total)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: MoMo Proof Inspection + Status Controls */}
            <div className="lg:col-span-5 space-y-4">
              <div className="border border-neutral-200 rounded-xl p-4 space-y-3 bg-neutral-50/70">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    MoMo Payment Proof Review
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-black">
                    <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{order.customer.momoNumber || order.customer.phone}</span>
                  </span>
                </div>

                {order.paymentProof?.momoReference && (
                  <div className="px-3 py-2 rounded-lg bg-white border border-neutral-200 text-xs tabular-nums">
                    <span className="text-neutral-500">Transaction ID: </span>
                    <span className="font-bold text-black">
                      {order.paymentProof.momoReference}
                    </span>
                  </div>
                )}

                {hasSafeProof && order.paymentProof ? (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setZoomedProof((prev) => !prev)}
                      className="w-full block rounded-xl overflow-hidden border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      <img
                        src={order.paymentProof.url}
                        alt={`MoMo payment proof for ${order.orderNumber}`}
                        data-testid="review-proof-image"
                        className={`w-full object-contain bg-white transition-all ${
                          zoomedProof ? 'max-h-[420px]' : 'max-h-[240px]'
                        }`}
                      />
                    </button>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-600">
                      <span className="truncate font-medium">
                        {order.paymentProof.fileName}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-neutral-200 font-semibold text-black shrink-0">
                        {order.paymentProof.storage === 'cloudinary'
                          ? 'Cloudinary CDN'
                          : 'Verified Upload'}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Uploaded {order.paymentProof.uploadedAt} · Click image to toggle zoom
                    </p>
                  </div>
                ) : (
                  <div
                    data-testid="review-no-proof-warning"
                    className="p-4 rounded-xl bg-white border border-dashed border-amber-300 text-center space-y-1.5"
                  >
                    <AlertTriangle
                      className="w-5 h-5 text-amber-600 mx-auto"
                      aria-hidden="true"
                    />
                    <p className="text-xs font-semibold text-black">
                      No payment screenshot attached yet
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      Wait for customer upload in their dashboard or confirm direct MoMo SMS receipt on {order.customer.momoNumber || order.customer.phone}.
                    </p>
                  </div>
                )}
              </div>

              {/* Fulfillment Status Control + PDF Studio Trigger */}
              <div className="border border-neutral-200 rounded-xl p-4 space-y-3 bg-white">
                <label
                  htmlFor="review-order-status-select"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500"
                >
                  Confirm Fulfillment Status
                </label>
                <select
                  id="review-order-status-select"
                  data-testid="review-status-select"
                  value={order.status}
                  onChange={(e) =>
                    onUpdateOrderStatus(
                      order.orderNumber,
                      e.target.value as OrderStatus
                    )
                  }
                  className="w-full min-h-[42px] px-3 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-black focus:outline-none focus:border-black"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  data-testid="review-open-pdf-studio-btn"
                  onClick={() => {
                    onClose();
                    onOpenCertModal(order.orderNumber);
                  }}
                  className="w-full min-h-[44px] rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-neutral-800 transition-colors"
                >
                  <QrCode className="w-4 h-4" aria-hidden="true" />
                  <span>Open QR PDF &amp; WhatsApp Studio</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
