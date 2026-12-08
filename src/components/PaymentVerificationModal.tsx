import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  QrCode,
  Share2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { BRAND_LOGO, STORE_CONTACT } from '../data/catalog';
import { OrderReceipt, StoreSettings } from '../types/shop';
import {
  buildPaymentVerificationPdf,
  downloadPaymentVerificationPdf,
  generateVerificationQrDataUrl,
} from '../utils/pdfGenerator';
import {
  buildWhatsAppSendHref,
  formatCurrency,
  formatWhatsAppVerificationMessage,
} from '../utils/shopLogic';

interface PaymentVerificationModalProps {
  order: OrderReceipt | null;
  storeSettings: StoreSettings;
  mode?: 'admin' | 'customer';
  onClose: () => void;
  onVerifyOrder?: (orderNumber: string) => void;
  onAssignCertificate?: (orderNumber: string) => void;
  onMarkWhatsappSent?: (orderNumber: string) => void;
  onOpenVerifyRoute: (verificationCode: string) => void;
}

export function PaymentVerificationModal({
  order,
  storeSettings,
  mode = 'admin',
  onClose,
  onVerifyOrder,
  onAssignCertificate,
  onMarkWhatsappSent,
  onOpenVerifyRoute,
}: PaymentVerificationModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [verificationUrl, setVerificationUrl] = useState<string>('');
  const [recipientPhone, setRecipientPhone] = useState<string>('');
  const [whatsappMessage, setWhatsappMessage] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [pdfDownloadedOnce, setPdfDownloadedOnce] = useState(false);
  const [canShareFiles, setCanShareFiles] = useState(false);

  useEffect(() => {
    setCanShareFiles(
      typeof navigator !== 'undefined' && typeof navigator.share === 'function'
    );
  }, []);

  useEffect(() => {
    if (!order) return;
    let active = true;
    setRecipientPhone(order.customer.phone);
    setWhatsappMessage(formatWhatsAppVerificationMessage(order, storeSettings));
    setPdfDownloadedOnce(false);
    setCopied(false);

    generateVerificationQrDataUrl(order, storeSettings).then((res) => {
      if (!active) return;
      setQrDataUrl(res.qrDataUrl);
      setVerificationUrl(res.verificationUrl);
    });

    return () => {
      active = false;
    };
  }, [order, storeSettings]);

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
  const whatsappHref = buildWhatsAppSendHref(recipientPhone, whatsappMessage);

  const handleDownloadPdf = async () => {
    setPdfDownloading(true);
    try {
      await downloadPaymentVerificationPdf(order, storeSettings);
      setPdfDownloadedOnce(true);
    } finally {
      setPdfDownloading(false);
    }
  };

  const handleSharePdf = async () => {
    if (!navigator.share) return;
    setPdfDownloading(true);
    try {
      const bundle = await buildPaymentVerificationPdf(order, storeSettings);
      const pdfBlob = bundle.doc.output('blob');
      const file = new File([pdfBlob], bundle.fileName, {
        type: 'application/pdf',
      });
      await navigator.share({
        title: `Payment Verification #${order.orderNumber}`,
        text: whatsappMessage,
        files: [file],
      });
      onMarkWhatsappSent?.(order.orderNumber);
    } catch {
      // User dismissed share sheet or browser restricted file sharing
    } finally {
      setPdfDownloading(false);
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const paymentLabel =
    order.customer.paymentMethod === 'momo'
      ? `Mobile Money (${order.customer.momoNumber || order.customer.phone})`
      : order.customer.paymentMethod === 'card'
        ? `Card •••• ${order.customer.cardLastFour || 'XXXX'}`
        : 'Cash on Delivery';

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[85] flex items-center justify-center p-0 sm:p-4 lg:p-6"
        role="dialog"
        aria-modal="true"
        aria-label="Payment Verification PDF & WhatsApp Dispatch"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
          onClick={onClose}
          aria-hidden="true"
        />

        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.99 }}
          transition={{ duration: 0.22 }}
          className="relative z-10 bg-white text-black w-full max-w-6xl h-full sm:h-auto sm:max-h-[92vh] overflow-y-auto border border-black shadow-2xl"
        >
          {/* Modal Top Bar */}
          <div className="px-4 sm:px-6 h-16 border-b border-neutral-200 flex items-center justify-between bg-white sticky top-0 z-20">
            <div className="flex items-center gap-3 min-w-0">
              <QrCode className="w-5 h-5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold uppercase tracking-[0.14em] truncate">
                  Payment Verification Certificate · #{order.orderNumber}
                </h2>
                <p className="text-[11px] text-neutral-500 font-semibold uppercase tracking-wider truncate">
                  Code: {order.verificationCode}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close payment verification studio"
              className="w-10 h-10 inline-flex items-center justify-center hover:bg-neutral-100 transition-colors shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* LEFT 7 COLS: Live Unique Visual Branded Certificate Preview */}
            <div className="lg:col-span-7 p-4 sm:p-6 bg-[#F5F5F5] border-b lg:border-b-0 lg:border-r border-neutral-200">
              <div
                data-testid="pdf-certificate-preview"
                className="bg-white border-2 border-black shadow-sm overflow-hidden"
              >
                {/* Certificate Top Black Header with Uploaded Brand Logo & Website Contact */}
                <div className="bg-black text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <img
                      src={BRAND_LOGO}
                      alt="aBOKI' Shop Logo"
                      className="w-14 h-14 object-contain border border-neutral-700 shrink-0"
                    />
                    <div className="space-y-0.5">
                      <p className="text-lg font-bold tracking-[0.22em] uppercase">
                        aBOKI&apos; SHOP
                      </p>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-300">
                        Official Payment Verification
                      </p>
                      <p className="text-[11px] text-neutral-400 tabular-nums">
                        {storeSettings.websiteUrl} · {storeSettings.phone}
                      </p>
                    </div>
                  </div>

                  <div className="border border-white/60 px-3.5 py-2.5 text-left sm:text-right shrink-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-300">
                      Unique Verification ID
                    </p>
                    <p className="text-sm font-bold tracking-wider tabular-nums">
                      {order.verificationCode}
                    </p>
                    <p className="text-[11px] text-neutral-300 tabular-nums">
                      Order #{order.orderNumber}
                    </p>
                  </div>
                </div>

                {/* Verification Status Seal Bar */}
                <div className="px-5 sm:px-6 py-3.5 bg-[#F5F5F5] border-b border-neutral-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span
                    className={`px-3 py-1 font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 ${
                      isVerified
                        ? 'bg-black text-white'
                        : 'bg-white text-black border border-black'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {isVerified ? 'PAYMENT VERIFIED' : 'AWAITING VERIFICATION'}
                    </span>
                  </span>
                  <span className="text-neutral-600 font-medium tabular-nums">
                    Issued: {order.createdAt}
                    {order.verifiedAt ? ` · Signed: ${order.verifiedAt}` : ''}
                  </span>
                </div>

                {/* Customer & Payment Spec */}
                <div className="p-5 sm:p-6 space-y-5 text-xs sm:text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="border border-neutral-200 p-3.5 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-500">
                        Customer &amp; Delivery
                      </p>
                      <p className="font-bold text-black">{order.customer.fullName}</p>
                      <p className="text-xs text-neutral-700 tabular-nums">
                        Phone / WhatsApp: {order.customer.phone}
                      </p>
                      <p className="text-xs text-neutral-700">{order.customer.email}</p>
                      <p className="text-xs text-neutral-600">
                        {order.customer.address}, {order.customer.city},{' '}
                        {order.customer.country}
                      </p>
                    </div>

                    <div className="border border-neutral-200 p-3.5 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-500">
                        Payment &amp; Store Contact
                      </p>
                      <p className="font-bold text-black">{paymentLabel}</p>
                      <p className="text-xs text-neutral-700 tabular-nums">
                        Line: {storeSettings.phone}
                      </p>
                      <p className="text-xs text-neutral-700">
                        IG: {STORE_CONTACT.instagramHandle} · FB: {STORE_CONTACT.facebookName} · TT: {STORE_CONTACT.tiktokHandle}
                      </p>
                      <p className="text-xs text-neutral-500">{storeSettings.location}</p>
                    </div>
                  </div>

                  {/* Line Items Table */}
                  <div className="border border-neutral-200 overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs tabular-nums">
                      <thead>
                        <tr className="bg-black text-white uppercase tracking-wider text-[10px]">
                          <th className="hidden sm:table-cell py-2.5 px-3">SKU</th>
                          <th className="py-2.5 px-2.5 sm:px-3">Footwear</th>
                          <th className="py-2.5 px-2 sm:px-3">Size</th>
                          <th className="py-2.5 px-2 sm:px-3">Qty</th>
                          <th className="py-2.5 px-2.5 sm:px-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200">
                        {order.items.map((item) => (
                          <tr key={`${item.product.id}-${item.size}`}>
                            <td className="hidden sm:table-cell py-2.5 px-3 font-semibold text-neutral-600">
                              {item.product.sku}
                            </td>
                            <td className="py-2.5 px-2.5 sm:px-3">
                              <p className="font-bold text-black">{item.product.name}</p>
                              <p className="text-[11px] text-neutral-500">
                                {item.product.colorway}
                              </p>
                            </td>
                            <td className="py-2.5 px-2 sm:px-3 font-bold whitespace-nowrap">EU {item.size}</td>
                            <td className="py-2.5 px-2 sm:px-3">{item.quantity}</td>
                            <td className="py-2.5 px-2.5 sm:px-3 text-right font-bold whitespace-nowrap">
                              {formatCurrency(item.product.price * item.quantity)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Totals & Live Scannable QR Code Authenticity Block */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                    <div className="sm:col-span-7 border border-black p-3.5 flex items-center gap-3.5 bg-white">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt={`QR code for ${order.verificationCode}`}
                          data-testid="verification-qr-img"
                          className="w-24 h-24 object-contain shrink-0 border border-neutral-200"
                        />
                      ) : (
                        <div className="w-24 h-24 bg-[#F5F5F5] flex items-center justify-center shrink-0">
                          <QrCode className="w-8 h-8 text-neutral-400" />
                        </div>
                      )}
                      <div className="min-w-0 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-black">
                          QR Verification Seal
                        </p>
                        <p className="text-[11px] text-neutral-600 break-all leading-snug">
                          {verificationUrl}
                        </p>
                        <button
                          type="button"
                          onClick={() => onOpenVerifyRoute(order.verificationCode)}
                          className="text-[11px] font-bold uppercase tracking-wider text-black underline underline-offset-4 hover:text-neutral-600 pt-0.5"
                        >
                          Open Live Verify Page
                        </button>
                      </div>
                    </div>

                    <div className="sm:col-span-5 border border-neutral-200 p-3.5 flex flex-col justify-between text-xs tabular-nums space-y-1.5">
                      <div className="flex justify-between text-neutral-600">
                        <span>Subtotal</span>
                        <span>{formatCurrency(order.totals.subtotal)}</span>
                      </div>
                      {order.totals.discount > 0 && (
                        <div className="flex justify-between text-black font-semibold">
                          <span>Discount ({storeSettings.promoCode})</span>
                          <span>-{formatCurrency(order.totals.discount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-neutral-600">
                        <span>Shipping</span>
                        <span>
                          {order.totals.shipping === 0
                            ? 'Complimentary'
                            : formatCurrency(order.totals.shipping)}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-black flex justify-between font-bold text-sm text-black">
                        <span>TOTAL VERIFIED</span>
                        <span>{formatCurrency(order.totals.total)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT 5 COLS: Review Proof, Assign PDF to Customer & WhatsApp Dispatch */}
            <div className="lg:col-span-5 p-4 sm:p-6 space-y-5 bg-white">
              {mode === 'admin' && (
                <div className="bg-[#F5F5F5] border border-neutral-200 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-black">
                      Customer Payment Proof
                    </p>
                    <span className="text-[11px] font-semibold text-neutral-600">
                      {order.paymentProof
                        ? order.paymentProof.storage === 'cloudinary'
                          ? 'Cloudinary Verified Host'
                          : 'Uploaded Receipt'
                        : 'Not Attached Yet'}
                    </span>
                  </div>

                  {order.paymentProof ? (
                    <div className="space-y-2">
                      <img
                        src={order.paymentProof.url}
                        alt={`Payment proof for ${order.orderNumber}`}
                        data-testid="modal-payment-proof-img"
                        className="w-full max-h-44 object-contain bg-white border border-neutral-300"
                      />
                      <p className="text-[11px] text-neutral-600 tabular-nums">
                        {order.paymentProof.fileName} · {order.paymentProof.uploadedAt}
                        {order.paymentProof.momoReference
                          ? ` · Ref: ${order.paymentProof.momoReference}`
                          : ''}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-neutral-600">
                      Customer has not uploaded a MoMo receipt screenshot yet. Verify MoMo balance on +250 794701058 before approving.
                    </p>
                  )}
                </div>
              )}

              {mode === 'admin' && (!isVerified || !order.certificateAssignedAt) && (
                <div className="bg-[#F5F5F5] border border-black p-4 space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-black">
                    {isVerified
                      ? 'Assign Official PDF to Customer'
                      : 'Step 1 · Confirm Payment & Assign PDF'}
                  </p>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    Approving payment signs the QR verification certificate and immediately delivers a live alert + PDF access to the customer&apos;s dashboard.
                  </p>
                  <button
                    type="button"
                    data-testid="assign-certificate-btn"
                    onClick={() => {
                      if (onAssignCertificate) {
                        onAssignCertificate(order.orderNumber);
                      } else if (onVerifyOrder) {
                        onVerifyOrder(order.orderNumber);
                      }
                    }}
                    className="w-full min-h-[42px] rounded-full bg-black text-white text-xs font-bold uppercase tracking-[0.14em] hover:bg-neutral-800 transition-colors"
                  >
                    Approve Payment &amp; Assign PDF to Customer
                  </button>
                </div>
              )}

              {order.certificateAssignedAt && (
                <div
                  data-testid="certificate-assigned-banner"
                  className="bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 space-y-1"
                >
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Official QR PDF Assigned to Customer</span>
                  </p>
                  <p className="text-[11px] text-emerald-800 tabular-nums">
                    Assigned {order.certificateAssignedAt} by{' '}
                    {order.certificateAssignedBy || "aBOKI' Admin Desk"}
                  </p>
                </div>
              )}

              {/* Download PDF Section */}
              <div className="space-y-3 border-b border-neutral-200 pb-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-black">
                  Official Signed PDF Export
                </p>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Generates a unique A4 monochrome PDF embedding the aBOKI&apos; logo, customer &amp; footwear details, website contacts, and the live QR code above.
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={pdfDownloading}
                    data-testid="download-pdf-btn"
                    className="flex-1 min-h-[46px] rounded-full bg-black text-white px-5 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 hover:bg-neutral-800 transition-colors disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {pdfDownloading ? 'Generating PDF...' : 'Download PDF'}
                    </span>
                  </button>

                  {canShareFiles && (
                    <button
                      type="button"
                      onClick={handleSharePdf}
                      disabled={pdfDownloading}
                      className="min-h-[46px] rounded-full border border-black bg-white text-black px-4 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 hover:bg-black hover:text-white transition-colors"
                    >
                      <Share2 className="w-4 h-4" aria-hidden="true" />
                      <span>Share File</span>
                    </button>
                  )}
                </div>
                {pdfDownloadedOnce && (
                  <p className="text-xs font-semibold text-black flex items-center gap-1.5">
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>
                      Downloaded aBOKI-Payment-Verification-{order.orderNumber}.pdf
                    </span>
                  </p>
                )}
              </div>

              {/* Send via WhatsApp to Customer Section (Admin mode only) */}
              {mode === 'admin' && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-black">
                      Send via WhatsApp to Customer
                    </p>
                    {order.whatsappSentAt && (
                      <span className="text-[11px] font-semibold text-neutral-600">
                        Dispatched {order.whatsappSentAt}
                      </span>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="wa-recipient-phone"
                      className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1"
                    >
                      Customer WhatsApp Number
                    </label>
                    <input
                      id="wa-recipient-phone"
                      type="tel"
                      value={recipientPhone}
                      onChange={(e) => setRecipientPhone(e.target.value)}
                      placeholder="+250 7XX XXX XXX"
                      className="w-full min-h-[42px] px-3 border border-neutral-300 text-sm text-black tabular-nums focus:outline-none focus:border-black"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="wa-message-body"
                      className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1"
                    >
                      WhatsApp Verification Message &amp; QR Link
                    </label>
                    <textarea
                      id="wa-message-body"
                      rows={5}
                      value={whatsappMessage}
                      onChange={(e) => setWhatsappMessage(e.target.value)}
                      className="w-full p-3 border border-neutral-300 text-xs leading-relaxed text-black focus:outline-none focus:border-black font-mono"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="whatsapp-send-link"
                      onClick={() => onMarkWhatsappSent?.(order.orderNumber)}
                      className="flex-1 min-h-[46px] rounded-full bg-black text-white px-5 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 hover:bg-neutral-800 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Send via WhatsApp</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyText}
                      className="min-h-[46px] rounded-full border border-neutral-300 bg-white text-black px-4 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 hover:border-black transition-colors"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" aria-hidden="true" />
                          <span>Copy Text</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
