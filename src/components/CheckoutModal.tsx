import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Globe,
  ImagePlus,
  Lock,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { BRAND_LOGO, STORE_CONTACT } from '../data/catalog';
import {
  CartItem,
  CheckoutForm,
  CustomerAccount,
  OrderReceipt,
  PaymentProof,
} from '../types/shop';
import {
  calculateCartTotals,
  createOrderNumber,
  createVerificationCode,
  formatCurrency,
  isSafeProofImageUrl,
  uploadPaymentProofFile,
  validateCheckoutForm,
} from '../utils/shopLogic';
import { SocialIcons } from './SocialIcons';

interface CheckoutModalProps {
  isOpen: boolean;
  account: CustomerAccount | null;
  items: CartItem[];
  promoCode: string;
  onClose: () => void;
  onOrderComplete: (receipt: OrderReceipt) => Promise<OrderReceipt>;
}

const INITIAL_FORM: CheckoutForm = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  country: 'Rwanda',
  postalCode: '',
  paymentMethod: 'momo',
  momoNumber: '',
  cardLastFour: '',
  notes: '',
};

const PROMO_CODE_LABEL = 'ABOKI10';

export function CheckoutModal({
  isOpen,
  account,
  items,
  promoCode,
  onClose,
  onOrderComplete,
}: CheckoutModalProps) {
  const [step, setStep] = useState<'shipping' | 'payment' | 'confirmed'>('shipping');
  const [form, setForm] = useState<CheckoutForm>(INITIAL_FORM);
  const [momoReference, setMomoReference] = useState('');
  const [paymentProof, setPaymentProof] = useState<PaymentProof | null>(null);
  const [proofUploading, setProofUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);

  useEffect(() => {
    if (isOpen && account && step === 'shipping') {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || account.fullName,
        email: prev.email || account.email,
        phone: prev.phone || account.phone,
        momoNumber: prev.momoNumber || account.phone,
        country: prev.country || account.country || 'Rwanda',
        paymentMethod: 'momo',
      }));
    }
  }, [isOpen, account, step]);

  const totals = calculateCartTotals(items, promoCode);

  const updateField = <K extends keyof CheckoutForm>(
    key: K,
    value: CheckoutForm[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCheckoutForm(form, { skipPaymentMethod: true });
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setStep('payment');
  };

  const handleProofFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofError(null);
    setProofUploading(true);
    try {
      const uploaded = await uploadPaymentProofFile(file, {
        momoReference: momoReference.trim(),
      });
      setPaymentProof(uploaded);
    } catch (err) {
      setProofError(
        err instanceof Error ? err.message : 'Unable to upload proof.'
      );
    } finally {
      setProofUploading(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const enforcedForm: CheckoutForm = {
      ...form,
      paymentMethod: 'momo',
      notes:
        momoReference.trim() && !form.notes.includes(momoReference.trim())
          ? `${form.notes ? `${form.notes} · ` : ''}MoMo Ref: ${momoReference.trim()}`
          : form.notes,
    };
    const validation = validateCheckoutForm(enforcedForm);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    const orderNum = createOrderNumber();
    const finalProof = paymentProof
      ? {
          ...paymentProof,
          momoReference:
            momoReference.trim() || paymentProof.momoReference || undefined,
        }
      : undefined;

    const orderReceipt: OrderReceipt = {
      orderNumber: orderNum,
      verificationCode: createVerificationCode(orderNum),
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      status: 'pending_verification',
      paymentStatus: 'unverified',
      accountId: account?.id,
      paymentProof: finalProof,
      customer: enforcedForm,
      items: [...items],
      totals,
    };

    setSubmissionError(null);
    setIsSubmitting(true);
    try {
      const savedReceipt = await onOrderComplete(orderReceipt);
      setReceipt(savedReceipt);
      setStep('confirmed');
    } catch (err) {
      setSubmissionError(
        err instanceof Error ? err.message : 'Unable to submit your order.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseModal = () => {
    if (isSubmitting) return;
    if (step === 'confirmed') {
      setStep('shipping');
      setForm(INITIAL_FORM);
      setMomoReference('');
      setPaymentProof(null);
      setProofError(null);
      setReceipt(null);
    }
    setErrors({});
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-0 sm:p-4 lg:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-heading"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={handleCloseModal}
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.99 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 bg-white text-black w-full max-w-5xl h-full sm:h-auto sm:max-h-[92vh] overflow-y-auto border border-black shadow-2xl"
          >
            {/* Nubikk-style Checkout Top Header */}
            <div className="px-4 sm:px-6 h-16 border-b border-neutral-200 flex items-center justify-between bg-white sticky top-0 z-20">
              <div className="flex items-center gap-3">
                <img
                  src={BRAND_LOGO}
                  alt="aBOKI' Shop"
                  className="h-8 w-8 object-contain bg-black p-0.5 shrink-0"
                />
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-black shrink-0" aria-hidden="true" />
                  <h2 id="checkout-heading" className="text-base sm:text-lg font-bold tracking-tight">
                    Secure Express Checkout
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Close checkout"
                className="w-11 h-11 -mr-2 inline-flex items-center justify-center hover:bg-neutral-100 transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Step Progress Indicator */}
            <div className="px-4 sm:px-6 py-3 bg-[#F5F5F5] border-b border-neutral-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 sm:gap-5 text-xs font-bold uppercase tracking-wider">
                <span className={step === 'shipping' ? 'text-black underline underline-offset-4' : 'text-neutral-500'}>
                  1. Delivery
                </span>
                <span aria-hidden="true" className="text-neutral-300">/</span>
                <span className={step === 'payment' ? 'text-black underline underline-offset-4' : 'text-neutral-500'}>
                  2. Payment
                </span>
                <span aria-hidden="true" className="text-neutral-300">/</span>
                <span className={step === 'confirmed' ? 'text-black underline underline-offset-4' : 'text-neutral-500'}>
                  3. Confirmation
                </span>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-neutral-600">
                <ShieldCheck className="w-4 h-4 text-black" aria-hidden="true" />
                <span>Encrypted Client Order</span>
              </span>
            </div>

            {/* Mobile Collapsible Order Summary Bar */}
            {step !== 'confirmed' && (
              <div className="lg:hidden border-b border-neutral-200 bg-white">
                <button
                  type="button"
                  onClick={() => setMobileSummaryOpen((prev) => !prev)}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-sm font-bold text-black"
                >
                  <span className="inline-flex items-center gap-2">
                    <span>
                      {mobileSummaryOpen ? 'Hide' : 'Show'} Order Summary ({totals.itemCount})
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        mobileSummaryOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="tabular-nums">{formatCurrency(totals.total)}</span>
                </button>
                {mobileSummaryOpen && (
                  <div className="px-4 pb-4 space-y-3 bg-[#F5F5F5] border-t border-neutral-200 pt-3">
                    {items.map((item) => (
                      <div
                        key={`mobile-${item.product.id}-${item.size}`}
                        className="flex items-center justify-between text-xs tabular-nums"
                      >
                        <span className="font-semibold text-black">
                          {item.product.name} (EU {item.size}) × {item.quantity}
                        </span>
                        <span className="font-bold">
                          {formatCurrency(item.product.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                    <div className="border-t border-neutral-300 pt-2 flex justify-between text-xs font-bold">
                      <span>Shipping</span>
                      <span>
                        {totals.shipping === 0
                          ? 'Complimentary'
                          : formatCurrency(totals.shipping)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            <AnimatePresence mode="wait">
              {step === 'confirmed' && receipt ? (
                <motion.div
                  key="confirmed"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="p-6 sm:p-10 space-y-8"
                >
                  <div className="flex items-start gap-4 border-b border-neutral-200 pb-6">
                    <CheckCircle2 className="w-8 h-8 text-black shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-neutral-500">
                        Order Submitted · Code: {receipt.verificationCode} · Awaiting Admin Review
                      </p>
                      <h3 className="text-2xl sm:text-3xl font-bold text-black tabular-nums">
                        Order #{receipt.orderNumber}
                      </h3>
                      <p className="text-sm text-neutral-600">
                        Thank you, {receipt.customer.fullName}. Receipt prepared for{' '}
                        <span className="font-semibold text-black">{receipt.customer.email}</span>.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                    <div className="border border-neutral-200 p-5 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                        Delivery Destination
                      </p>
                      <p className="font-bold text-black">{receipt.customer.fullName}</p>
                      <p className="text-neutral-700">{receipt.customer.address}</p>
                      <p className="text-neutral-700">
                        {receipt.customer.city}, {receipt.customer.country}{' '}
                        {receipt.customer.postalCode}
                      </p>
                      <p className="text-neutral-700 tabular-nums">
                        Phone: {receipt.customer.phone}
                      </p>
                    </div>

                    <div className="border border-neutral-200 p-5 space-y-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                        MoMo Payment &amp; Proof Status
                      </p>
                      <p className="font-bold text-black">
                        Mobile Money ({receipt.customer.momoNumber})
                      </p>
                      {receipt.paymentProof?.momoReference && (
                        <p className="text-xs text-neutral-700 tabular-nums">
                          Transaction ID: <span className="font-semibold text-black">{receipt.paymentProof.momoReference}</span>
                        </p>
                      )}
                      {receipt.paymentProof && isSafeProofImageUrl(receipt.paymentProof.url) ? (
                        <div className="flex items-center gap-3 p-2.5 bg-[#F5F5F5] border border-neutral-200">
                          <img
                            src={receipt.paymentProof.url}
                            alt="Uploaded MoMo receipt"
                            className="w-12 h-12 object-cover border border-neutral-300 bg-white shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-emerald-700 truncate">
                              Payment Proof Attached
                            </p>
                            <p className="text-[11px] text-neutral-600 truncate">
                              Pending Admin review before QR PDF certificate assignment
                            </p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2">
                          You can upload your MoMo payment screenshot anytime inside Your Account dashboard for faster admin verification.
                        </p>
                      )}
                      <p className="text-neutral-600">
                        Need dispatch updates? Call{' '}
                        <a
                          href={STORE_CONTACT.phoneHref}
                          className="font-bold text-black underline whitespace-nowrap"
                        >
                          {STORE_CONTACT.phone}
                        </a>
                        .
                      </p>
                      <SocialIcons variant="circle-dark" />
                    </div>
                  </div>

                  <div className="border border-neutral-200 p-5 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                      Receipt Summary
                    </p>
                    <div className="divide-y divide-neutral-200">
                      {receipt.items.map((item) => (
                        <div
                          key={`${item.product.id}-${item.size}`}
                          className="py-2.5 flex justify-between text-sm tabular-nums"
                        >
                          <span>
                            {item.product.name} (EU {item.size}) × {item.quantity}
                          </span>
                          <span className="font-semibold">
                            {formatCurrency(item.product.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="border-t border-black pt-3 flex justify-between text-base font-bold tabular-nums">
                      <span>Total Due via MoMo</span>
                      <span>{formatCurrency(receipt.totals.total)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="w-full sm:w-auto min-h-[48px] px-8 rounded-full bg-black text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors"
                  >
                    Continue Shopping
                  </button>
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {/* Form Column */}
                  <div className="lg:col-span-7 p-5 sm:p-8 border-b lg:border-b-0 lg:border-r border-neutral-200">
                    {step === 'shipping' ? (
                      <motion.form
                        key="shipping-step"
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -12 }}
                        transition={{ duration: 0.2 }}
                        onSubmit={handleContinueToPayment}
                        noValidate
                        className="space-y-4"
                      >
                        <h3 className="text-xl font-bold text-black">
                          Shipping &amp; Contact Information
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label htmlFor="checkout-name" className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                              Full Name *
                            </label>
                            <input
                              id="checkout-name"
                              type="text"
                              value={form.fullName}
                              onChange={(e) => updateField('fullName', e.target.value)}
                              placeholder="Client Full Name"
                              className="w-full min-h-[44px] px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                            />
                            {errors.fullName && (
                              <p className="text-xs font-semibold text-black mt-1">
                                Warning: {errors.fullName}
                              </p>
                            )}
                          </div>

                          <div>
                            <label htmlFor="checkout-email" className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                              Email Address *
                            </label>
                            <input
                              id="checkout-email"
                              type="email"
                              value={form.email}
                              onChange={(e) => updateField('email', e.target.value)}
                              placeholder="client@example.com"
                              className="w-full min-h-[44px] px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                            />
                            {errors.email && (
                              <p className="text-xs font-semibold text-black mt-1">
                                Warning: {errors.email}
                              </p>
                            )}
                          </div>
                        </div>

                        <div>
                          <label htmlFor="checkout-phone" className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                            Phone / WhatsApp Number *
                          </label>
                          <input
                            id="checkout-phone"
                            type="tel"
                            value={form.phone}
                            onChange={(e) => updateField('phone', e.target.value)}
                            placeholder="+250 794701058"
                            className="w-full min-h-[44px] px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                          />
                          {errors.phone && (
                            <p className="text-xs font-semibold text-black mt-1">
                              Warning: {errors.phone}
                            </p>
                          )}
                        </div>

                        <div>
                          <label htmlFor="checkout-address" className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                            Street Address *
                          </label>
                          <input
                            id="checkout-address"
                            type="text"
                            value={form.address}
                            onChange={(e) => updateField('address', e.target.value)}
                            placeholder="KN 14 Ave, Building 8"
                            className="w-full min-h-[44px] px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                          />
                          {errors.address && (
                            <p className="text-xs font-semibold text-black mt-1">
                              Warning: {errors.address}
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div>
                            <label htmlFor="checkout-city" className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                              City *
                            </label>
                            <input
                              id="checkout-city"
                              type="text"
                              value={form.city}
                              onChange={(e) => updateField('city', e.target.value)}
                              placeholder="Kigali"
                              className="w-full min-h-[44px] px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                            />
                            {errors.city && (
                              <p className="text-xs font-semibold text-black mt-1">
                                Warning: {errors.city}
                              </p>
                            )}
                          </div>

                          <div>
                            <label htmlFor="checkout-country" className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                              Country *
                            </label>
                            <input
                              id="checkout-country"
                              type="text"
                              value={form.country}
                              onChange={(e) => updateField('country', e.target.value)}
                              className="w-full min-h-[44px] px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                            />
                            {errors.country && (
                              <p className="text-xs font-semibold text-black mt-1">
                                Warning: {errors.country}
                              </p>
                            )}
                          </div>

                          <div>
                            <label htmlFor="checkout-postal" className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                              Postal Code
                            </label>
                            <input
                              id="checkout-postal"
                              type="text"
                              value={form.postalCode}
                              onChange={(e) => updateField('postalCode', e.target.value)}
                              placeholder="Optional"
                              className="w-full min-h-[44px] px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="w-full min-h-[50px] rounded-full bg-black text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-neutral-800 transition-colors mt-2"
                        >
                          Continue to MoMo Payment
                        </button>
                      </motion.form>
                    ) : (
                      <motion.form
                        key="payment-step"
                        initial={{ opacity: 0, x: 12 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 12 }}
                        transition={{ duration: 0.2 }}
                        onSubmit={handlePlaceOrder}
                        noValidate
                        className="space-y-5"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="text-xl font-bold text-black">
                            Pay with Mobile Money
                          </h3>
                          <button
                            type="button"
                            onClick={() => setStep('shipping')}
                            className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider underline underline-offset-4"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit Shipping</span>
                          </button>
                        </div>

                        {/* Payment Gateway Selection: MoMo Active, Card & Other Gateways Coming Soon */}
                        <div className="space-y-2.5" role="radiogroup" aria-label="Payment gateway">
                          <div className="w-full text-left p-4 border-2 border-black bg-[#F5F5F5]">
                            <div className="flex items-center justify-between gap-3">
                              <span className="inline-flex items-center gap-2.5 text-sm font-bold text-black">
                                <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>Mobile Money (MTN MoMo / Airtel Money)</span>
                              </span>
                              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 shrink-0">
                                Active · Instant
                              </span>
                            </div>
                            <p className="text-xs text-neutral-600 mt-1 pl-6">
                              Send {formatCurrency(totals.total)} via MoMo, upload your receipt screenshot, and Admin will review before issuing your official QR PDF certificate.
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled
                            data-testid="checkout-gateway-card-disabled"
                            aria-disabled="true"
                            className="w-full text-left p-4 border border-neutral-200 bg-neutral-50 opacity-65 cursor-not-allowed"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-neutral-500">
                                <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>Debit or Credit Card (Visa / Mastercard)</span>
                              </span>
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border border-neutral-300 bg-white text-neutral-600 shrink-0">
                                Coming Soon
                              </span>
                            </div>
                            <p className="text-xs text-neutral-500 mt-1 pl-6">
                              International card acquiring is coming soon. Please initiate payment via Mobile Money above.
                            </p>
                          </button>

                          <button
                            type="button"
                            disabled
                            data-testid="checkout-gateway-other-disabled"
                            aria-disabled="true"
                            className="w-full text-left p-4 border border-neutral-200 bg-neutral-50 opacity-65 cursor-not-allowed"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-neutral-500">
                                <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>Other Gateways (Bank Transfer / PayPal / Apple Pay)</span>
                              </span>
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border border-neutral-300 bg-white text-neutral-600 shrink-0">
                                Coming Soon
                              </span>
                            </div>
                            <p className="text-xs text-neutral-500 mt-1 pl-6">
                              Additional payment gateways are coming soon. Use Mobile Money (MTN MoMo / Airtel) to complete your order now.
                            </p>
                          </button>
                        </div>

                        {/* MoMo Merchant Transfer Guide + Details */}
                        <div className="bg-[#F5F5F5] border border-neutral-200 p-4 space-y-4">
                          <div className="bg-white border border-neutral-200 p-3 text-xs space-y-1">
                            <p className="font-bold uppercase tracking-wider text-neutral-500">
                              Merchant Transfer Details
                            </p>
                            <p className="text-black font-semibold">
                              MoMo Pay / Line: <span className="tabular-nums font-bold">{STORE_CONTACT.phone}</span> · aBOKI&apos; Shop Kigali
                            </p>
                            <p className="text-neutral-600 tabular-nums">
                              Amount Due: <span className="font-bold text-black">{formatCurrency(totals.total)}</span>
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label htmlFor="momo-number" className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                                Your MoMo Phone Number *
                              </label>
                              <input
                                id="momo-number"
                                type="tel"
                                value={form.momoNumber}
                                onChange={(e) => updateField('momoNumber', e.target.value)}
                                placeholder="+250 788 000 000"
                                className="w-full min-h-[44px] px-3.5 bg-white border border-neutral-300 text-sm focus:outline-none focus:border-black"
                              />
                              {errors.momoNumber && (
                                <p className="text-xs font-semibold text-black mt-1">
                                  Warning: {errors.momoNumber}
                                </p>
                              )}
                            </div>

                            <div>
                              <label htmlFor="momo-reference" className="block text-xs font-bold uppercase tracking-wider mb-1.5">
                                MoMo Transaction ID (Optional)
                              </label>
                              <input
                                id="momo-reference"
                                type="text"
                                value={momoReference}
                                onChange={(e) => setMomoReference(e.target.value)}
                                placeholder="e.g. TXN-8849201"
                                className="w-full min-h-[44px] px-3.5 bg-white border border-neutral-300 text-sm tabular-nums focus:outline-none focus:border-black"
                              />
                            </div>
                          </div>

                          {/* Cloudinary Payment Proof Image Upload */}
                          <div className="pt-2 border-t border-neutral-200 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <label
                                htmlFor="checkout-proof-upload"
                                className="text-xs font-bold uppercase tracking-wider text-black"
                              >
                                Upload Payment Proof Screenshot (Cloudinary)
                              </label>
                              <span className="text-[11px] text-neutral-500">
                                PNG, JPG or WEBP · max 5 MB
                              </span>
                            </div>

                            {paymentProof && isSafeProofImageUrl(paymentProof.url) ? (
                              <div className="flex items-center gap-3 p-3 bg-white border border-black">
                                <img
                                  src={paymentProof.url}
                                  alt="MoMo payment proof preview"
                                  data-testid="checkout-proof-preview"
                                  className="w-16 h-16 object-cover border border-neutral-200 shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-bold text-black truncate">
                                    {paymentProof.fileName}
                                  </p>
                                  <p className="text-[11px] text-emerald-700 font-semibold">
                                    Uploaded ({paymentProof.storage === 'cloudinary' ? 'Cloudinary CDN' : 'Encrypted Preview'})
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setPaymentProof(null)}
                                  aria-label="Remove payment proof screenshot"
                                  className="p-2 text-neutral-500 hover:text-red-600 transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              </div>
                            ) : (
                              <label
                                htmlFor="checkout-proof-upload"
                                className={`flex flex-col sm:flex-row items-center justify-center gap-2.5 p-4 border border-dashed border-neutral-400 bg-white hover:border-black transition-colors cursor-pointer ${
                                  proofUploading ? 'opacity-60 pointer-events-none' : ''
                                }`}
                              >
                                <ImagePlus className="w-5 h-5 text-black shrink-0" aria-hidden="true" />
                                <span className="text-xs font-semibold text-black text-center">
                                  {proofUploading
                                    ? 'Uploading proof image to Cloudinary...'
                                    : 'Choose MoMo SMS / App Receipt Screenshot'}
                                </span>
                                <input
                                  id="checkout-proof-upload"
                                  data-testid="checkout-proof-input"
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  disabled={proofUploading}
                                  onChange={handleProofFileChange}
                                  className="sr-only"
                                />
                              </label>
                            )}

                            {proofError && (
                              <p className="text-xs font-semibold text-red-700">
                                {proofError}
                              </p>
                            )}
                            {submissionError && (
                              <p role="alert" className="text-xs font-semibold text-red-700">
                                {submissionError}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={proofUploading || isSubmitting}
                          data-testid="checkout-submit-btn"
                          className="w-full min-h-[50px] rounded-full bg-black text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-neutral-800 transition-colors tabular-nums disabled:opacity-50"
                        >
                          {proofUploading
                            ? 'Uploading Proof...'
                            : isSubmitting
                              ? 'Submitting Order...'
                              : `Submit MoMo Order — ${formatCurrency(totals.total)}`}
                        </button>
                      </motion.form>
                    )}
                  </div>

                  {/* Desktop Sticky Order Summary Column */}
                  <div className="hidden lg:flex lg:col-span-5 bg-[#F5F5F5] p-8 flex-col justify-between space-y-6">
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-black">
                        Order Summary ({totals.itemCount})
                      </h3>

                      <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                        {items.map((item) => (
                          <div
                            key={`${item.product.id}-${item.size}`}
                            className="flex items-center gap-3 text-sm"
                          >
                            <img
                              src={item.product.image}
                              alt={item.product.name}
                              referrerPolicy="no-referrer"
                              className="w-16 h-16 object-cover bg-white border border-neutral-200 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-black truncate">
                                {item.product.name}
                              </p>
                              <p className="text-xs text-neutral-600 tabular-nums">
                                EU {item.size} × {item.quantity}
                              </p>
                            </div>
                            <span className="font-bold text-black tabular-nums shrink-0">
                              {formatCurrency(item.product.price * item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-neutral-300 pt-4 space-y-2 text-sm tabular-nums">
                      <div className="flex justify-between text-neutral-600">
                        <span>Subtotal</span>
                        <span>{formatCurrency(totals.subtotal)}</span>
                      </div>
                      {totals.discount > 0 && (
                        <div className="flex justify-between text-black font-semibold">
                          <span>Discount ({PROMO_CODE_LABEL})</span>
                          <span>−{formatCurrency(totals.discount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-neutral-600">
                        <span>Shipping</span>
                        <span>
                          {totals.shipping === 0
                            ? 'Complimentary'
                            : formatCurrency(totals.shipping)}
                        </span>
                      </div>
                      <div className="flex justify-between text-base font-bold text-black pt-2 border-t border-black">
                        <span>Total</span>
                        <span>{formatCurrency(totals.total)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
