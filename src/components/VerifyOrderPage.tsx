import { ArrowLeft, CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BRAND_LOGO } from '../data/catalog';
import { apiVerifyOrderByCode } from '../services/apiClient';
import { OrderReceipt, StoreSettings } from '../types/shop';
import {
  downloadPaymentVerificationPdf,
  generateVerificationQrDataUrl,
} from '../utils/pdfGenerator';
import { formatCurrency } from '../utils/shopLogic';

interface VerifyOrderPageProps {
  queryCode: string;
  orders: OrderReceipt[];
  storeSettings: StoreSettings;
  onBackHome: () => void;
}

export function VerifyOrderPage({
  queryCode,
  orders,
  storeSettings,
  onBackHome,
}: VerifyOrderPageProps) {
  const [qrUrl, setQrUrl] = useState('');
  const [remoteOrder, setRemoteOrder] = useState<OrderReceipt | null>(null);
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const normalized = queryCode.trim().toUpperCase();
  const localMatch = orders.find(
    (o) =>
      o.verificationCode.toUpperCase() === normalized ||
      o.orderNumber.toUpperCase() === normalized
  );
  const order = localMatch || remoteOrder;

  useEffect(() => {
    if (localMatch || !normalized) {
      setLoading(false);
      setRemoteOrder(null);
      setLookupError(null);
      return;
    }
    let active = true;
    setRemoteOrder(null);
    setLookupError(null);
    setLoading(true);
    apiVerifyOrderByCode(normalized)
      .then((fetched) => {
        if (active) setRemoteOrder(fetched);
      })
      .catch((error: unknown) => {
        if (active) {
          setRemoteOrder(null);
          setLookupError(
            error instanceof Error ? error.message : 'Unable to verify this order.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [localMatch, normalized, retryCount]);

  useEffect(() => {
    if (!order) return;
    generateVerificationQrDataUrl(order, storeSettings).then((res) =>
      setQrUrl(res.qrDataUrl)
    );
  }, [order, storeSettings]);

  return (
    <section className="py-10 sm:py-16 bg-white min-h-[70vh] pb-24 lg:pb-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-neutral-700 hover:text-black"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Return to Storefront</span>
        </button>

        {loading ? (
          <div className="border border-neutral-200 bg-[#F5F5F5] p-10 text-center text-sm text-neutral-700">
            Checking verification record...
          </div>
        ) : !order && lookupError ? (
          <div
            role="alert"
            className="border-2 border-red-300 bg-red-50 p-8 text-center space-y-3"
          >
            <h1 className="text-2xl font-bold uppercase tracking-tight">
              Verification Lookup Failed
            </h1>
            <p className="text-sm text-red-900">{lookupError}</p>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="rounded-full bg-black px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
            >
              Retry
            </button>
          </div>
        ) : !order ? (
          <div className="border-2 border-black bg-[#F5F5F5] p-8 text-center space-y-3">
            <QrCode className="w-10 h-10 mx-auto text-neutral-600" aria-hidden="true" />
            <h1 className="text-2xl font-bold uppercase tracking-tight">
              Verification Record Not Found
            </h1>
            <p className="text-sm text-neutral-700">
              Code <span className="font-bold text-black">{queryCode || 'N/A'}</span> does not match an active order on this store. Contact{' '}
              <span className="font-bold text-black">{storeSettings.phone}</span> for assistance.
            </p>
          </div>
        ) : (
          <div className="border-2 border-black bg-white shadow-sm overflow-hidden">
            <div className="bg-black text-white p-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={BRAND_LOGO}
                  alt="aBOKI' Shop"
                  className="w-12 h-12 object-contain border border-neutral-700"
                />
                <div>
                  <h1 className="text-lg font-bold uppercase tracking-[0.16em]">
                    Official Verification Check
                  </h1>
                  <p className="text-xs text-neutral-300">
                    {storeSettings.brandName} · {storeSettings.phone}
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 bg-white text-black text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>
                  {order.paymentStatus === 'verified' ? 'Verified' : 'Pending'}
                </span>
              </span>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                    Verification Certificate
                  </p>
                  <p className="text-xl font-bold tabular-nums">
                    {order.verificationCode}
                  </p>
                  <p className="text-xs text-neutral-700 mt-1">
                    Order #{order.orderNumber} · {order.createdAt}
                  </p>
                </div>
                {qrUrl && (
                  <img
                    src={qrUrl}
                    alt={`QR verification code for ${order.verificationCode}`}
                    className="w-24 h-24 border border-neutral-300"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                    Customer
                  </p>
                  <p className="font-bold text-black">{order.customer.fullName}</p>
                  <p className="text-xs text-neutral-700">
                    {order.customer.city}, {order.customer.country}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                    Verified Total
                  </p>
                  <p className="text-lg font-bold tabular-nums">
                    {formatCurrency(order.totals.total)}
                  </p>
                  {order.verifiedAt && (
                    <p className="text-xs text-neutral-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Verified {order.verifiedAt}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="border-t border-neutral-200 pt-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                  Verified Items
                </p>
                {order.items.map((item) => (
                  <div
                    key={`${item.product.id}-${item.size}`}
                    className="flex justify-between text-sm py-1 border-b border-neutral-100"
                  >
                    <span>
                      {item.product.name} (EU {item.size}) × {item.quantity}
                    </span>
                    <span className="font-bold tabular-nums">
                      {formatCurrency(item.product.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => downloadPaymentVerificationPdf(order, storeSettings)}
                className="w-full min-h-[46px] rounded-full bg-black text-white text-xs font-bold uppercase tracking-[0.14em] hover:bg-neutral-800 transition-colors"
              >
                Download Official PDF Copy
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
