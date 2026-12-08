import axios from 'axios';
import type { SyntheticEvent } from 'react';
import {
  CartItem,
  CartTotals,
  CheckoutForm,
  FilterState,
  OrderReceipt,
  Product,
  StoreSettings,
} from '../types/shop';

export const FALLBACK_PRODUCT_IMAGE =
  '/src/assets/images/shoe_jase_morris_white_1796545250744.jpg';

export function handleProductImageError(
  event: SyntheticEvent<HTMLImageElement>
): void {
  const img = event.currentTarget;
  if (img.dataset.fallbackApplied === '1') return;
  img.dataset.fallbackApplied = '1';
  img.src = FALLBACK_PRODUCT_IMAGE;
}

export const FREE_SHIPPING_THRESHOLD = 375000;
export const STANDARD_SHIPPING_FEE = 15000;
export const PROMO_CODE = 'ABOKI10';
export const PROMO_DISCOUNT_RATE = 0.1;

export function filterAndSortProducts(
  products: Product[],
  filters: FilterState
): Product[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = products.filter((product) => {
    if (filters.gender !== 'all') {
      if (product.gender !== 'unisex' && product.gender !== filters.gender) {
        return false;
      }
    }

    if (filters.category !== 'all' && product.category !== filters.category) {
      return false;
    }

    if (filters.sizes.length > 0) {
      const hasAnySelectedSize = filters.sizes.some((s) =>
        product.sizes.includes(s)
      );
      if (!hasAnySelectedSize) {
        return false;
      }
    }

    if (query.length > 0) {
      const cleanNumeric = query.replace(/^eu\s*/i, '');
      const numericSizeQuery = Number(cleanNumeric);
      const matchesSize =
        !Number.isNaN(numericSizeQuery) &&
        numericSizeQuery >= 36 &&
        numericSizeQuery <= 46 &&
        product.sizes.includes(numericSizeQuery);

      const searchable = [
        product.name,
        product.subtitle,
        product.category,
        product.gender,
        product.material,
        product.colorway,
        product.sole,
        product.sku,
        product.tag ?? '',
        product.description,
      ]
        .join(' ')
        .toLowerCase();

      if (!searchable.includes(query) && !matchesSize) {
        return false;
      }
    }

    return true;
  });

  if (filters.sort === 'price-asc') {
    return [...filtered].sort((a, b) => a.price - b.price);
  }
  if (filters.sort === 'price-desc') {
    return [...filtered].sort((a, b) => b.price - a.price);
  }
  return filtered;
}

export function addToCart(
  items: CartItem[],
  product: Product,
  size: number,
  quantity = 1
): CartItem[] {
  if (quantity <= 0 || !product.sizes.includes(size)) {
    return items;
  }

  const existingIndex = items.findIndex(
    (item) => item.product.id === product.id && item.size === size
  );

  if (existingIndex === -1) {
    return [...items, { product, size, quantity }];
  }

  return items.map((item, idx) =>
    idx === existingIndex
      ? { ...item, quantity: item.quantity + quantity }
      : item
  );
}

export function updateCartQuantity(
  items: CartItem[],
  productId: string,
  size: number,
  nextQuantity: number
): CartItem[] {
  if (nextQuantity <= 0) {
    return items.filter(
      (item) => !(item.product.id === productId && item.size === size)
    );
  }

  return items.map((item) =>
    item.product.id === productId && item.size === size
      ? { ...item, quantity: nextQuantity }
      : item
  );
}

export function calculateCartTotals(
  items: CartItem[],
  promoCode = ''
): CartTotals {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const normalizedCode = promoCode.trim().toUpperCase();
  const promoApplied = normalizedCode === PROMO_CODE && subtotal > 0;
  const discount = promoApplied
    ? Math.round(subtotal * PROMO_DISCOUNT_RATE)
    : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);

  const shipping =
    subtotal === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;

  const freeShippingRemaining = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - discountedSubtotal
  );

  return {
    itemCount,
    subtotal,
    discount,
    shipping,
    total: discountedSubtotal + shipping,
    freeShippingRemaining,
    promoApplied,
  };
}

export function validateCheckoutForm(
  form: CheckoutForm,
  options?: { skipPaymentMethod?: boolean }
): {
  isValid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (form.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(form.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  const digits = form.phone.replace(/[^\d+]/g, '');
  if (digits.length < 8) {
    errors.phone = 'Please enter a valid contact phone number.';
  }

  if (form.address.trim().length < 5) {
    errors.address = 'Please enter your street address.';
  }

  if (form.city.trim().length < 2) {
    errors.city = 'Please enter your city.';
  }

  if (form.country.trim().length < 2) {
    errors.country = 'Please enter your country.';
  }

  if (!options?.skipPaymentMethod) {
    if (form.paymentMethod !== 'momo') {
      errors.paymentMethod =
        'Card and other payment gateways are coming soon. Please pay via Mobile Money (MTN MoMo / Airtel).';
    } else {
      const momoDigits = form.momoNumber.replace(/[^\d+]/g, '');
      if (momoDigits.length < 8) {
        errors.momoNumber = 'Please enter a valid Mobile Money number.';
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function isSafeProofImageUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return (
    /^\/api\/proofs\/[a-zA-Z0-9._-]+$/.test(trimmed) ||
    /^https?:\/\//i.test(trimmed) ||
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)
  );
}

export function formatCurrency(amount: number): string {
  return `RWF ${Math.round(amount).toLocaleString('en-US')}`;
}

export function createOrderNumber(seed = Date.now()): string {
  const suffix = String(seed % 10000).padStart(4, '0');
  return `ABK-2026-${suffix}`;
}

export function createVerificationCode(orderNumber: string): string {
  const clean = orderNumber.replace(/[^A-Z0-9]/gi, '');
  let checksum = 0;
  for (let i = 0; i < clean.length; i += 1) {
    checksum = (checksum * 31 + clean.charCodeAt(i)) % 9973;
  }
  const suffix = String(checksum).padStart(4, '0');
  return `ABK-VER-${clean.slice(-4)}-${suffix}`;
}

export function sanitizeWhatsAppDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '250794701058';
  if (digits.startsWith('0') && digits.length === 10) {
    return `250${digits.slice(1)}`;
  }
  return digits;
}

export function buildVerificationUrl(
  verificationCode: string,
  baseUrl?: string
): string {
  const origin =
    baseUrl ||
    (typeof window !== 'undefined'
      ? window.location.origin
      : 'https://abokshop.vercel.app');
  return `${origin.replace(/\/$/, '')}/#/verify/${verificationCode}`;
}

export function formatWhatsAppVerificationMessage(
  order: OrderReceipt,
  settings: StoreSettings
): string {
  const lines = order.items
    .map(
      (item) =>
        `• ${item.product.name} (EU ${item.size}) × ${item.quantity} — ${formatCurrency(item.product.price * item.quantity)}`
    )
    .join('\n');

  const paymentMethodLabel =
    order.customer.paymentMethod === 'momo'
      ? `Mobile Money (${order.customer.momoNumber || order.customer.phone})`
      : order.customer.paymentMethod === 'card'
        ? `Card (•••• ${order.customer.cardLastFour || 'Verified'})`
        : 'Cash on Delivery';

  const statusText =
    order.paymentStatus === 'verified'
      ? 'PAYMENT VERIFIED'
      : 'PENDING VERIFICATION';

  const verifyUrl = buildVerificationUrl(
    order.verificationCode,
    settings.websiteUrl
  );

  return [
    `*${settings.brandName.toUpperCase()} — OFFICIAL PAYMENT VERIFICATION*`,
    `Hello ${order.customer.fullName},`,
    ``,
    `Your official payment verification certificate is ready:`,
    `• *Order No:* #${order.orderNumber}`,
    `• *Verification ID:* ${order.verificationCode}`,
    `• *Payment Status:* ${statusText}`,
    `• *Method:* ${paymentMethodLabel}`,
    ``,
    `*Ordered Footwear:*`,
    lines,
    ``,
    `• *Total Verified:* ${formatCurrency(order.totals.total)}`,
    `• *Verify QR / Receipt Online:* ${verifyUrl}`,
    ``,
    `Concierge: ${settings.phone} | Website: ${settings.websiteUrl}`,
    `Please find your signed PDF certificate attached.`,
  ].join('\n');
}

export function buildWhatsAppSendHref(phone: string, message: string): string {
  const digits = sanitizeWhatsAppDigits(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

const ALLOWED_PROOF_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_PROOF_BYTES = 5 * 1024 * 1024;

export async function uploadPaymentProofFile(
  file: File,
  options?: { orderNumber?: string; momoReference?: string }
): Promise<{
  url: string;
  publicId: string;
  fileName: string;
  uploadedAt: string;
  momoReference?: string;
  storage: 'cloudinary' | 'local-preview';
}> {
  if (!ALLOWED_PROOF_MIMES.has(file.type)) {
    throw new Error('Please upload a PNG, JPG, or WEBP screenshot.');
  }
  if (file.size > MAX_PROOF_BYTES) {
    throw new Error('Image must be smaller than 5 MB.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  let payload: {
    error?: string;
    url?: string;
    publicId?: string;
    fileName?: string;
    uploadedAt?: string;
    momoReference?: string;
    storage?: 'cloudinary' | 'local-preview';
  };

  try {
    const response = await axios.post('/api/upload-proof', {
      dataUrl,
      fileName: file.name,
      orderNumber: options?.orderNumber || '',
      momoReference: options?.momoReference || '',
    });
    payload = response.data;
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const serverErr = (err.response?.data as { error?: string } | undefined)
        ?.error;
      throw new Error(serverErr || 'Unable to upload payment proof.');
    }
    throw new Error('Unable to upload payment proof.');
  }

  if (!payload?.url) {
    throw new Error(payload?.error || 'Unable to upload payment proof.');
  }

  return {
    url: payload.url,
    publicId: payload.publicId || `proof-${Date.now()}`,
    fileName: payload.fileName || file.name,
    uploadedAt:
      payload.uploadedAt ||
      new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    momoReference: options?.momoReference?.trim() || payload.momoReference,
    storage: payload.storage === 'cloudinary' ? 'cloudinary' : 'local-preview',
  };
}

