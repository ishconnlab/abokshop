export type GenderCategory = 'women' | 'men' | 'unisex';
export type FootwearCategory = 'sneakers' | 'boots' | 'loafers' | 'accessories';
export type GenderFilter = 'all' | 'women' | 'men';
export type CategoryFilter = 'all' | FootwearCategory;
export type SortOption = 'featured' | 'price-asc' | 'price-desc';
export type PaymentMethod = 'card' | 'momo' | 'cod';
export type PageRoute =
  | 'home'
  | 'collection'
  | 'product'
  | 'support'
  | 'wishlist'
  | 'account'
  | 'admin'
  | 'verify'
  | 'not_found';
export type SupportTab = 'sizing' | 'craft' | 'delivery' | 'contact';

export type OrderStatus =
  | 'pending_verification'
  | 'payment_verified'
  | 'dispatched'
  | 'delivered'
  | 'cancelled';

export type PaymentVerificationStatus = 'unverified' | 'verified' | 'flagged';

export interface Product {
  id: string;
  sku: string;
  name: string;
  subtitle: string;
  category: FootwearCategory;
  gender: GenderCategory;
  price: number;
  compareAtPrice?: number;
  colorway: string;
  colorGroup?: string;
  material: string;
  sole: string;
  heelHeight?: string;
  soleThickness?: string;
  fitNote: string;
  description: string;
  image: string;
  gallery?: string[];
  sizes: number[];
  tag?: string;
}

export interface FilterState {
  gender: GenderFilter;
  category: CategoryFilter;
  sizes: number[];
  search: string;
  sort: SortOption;
}

export interface CartItem {
  product: Product;
  size: number;
  quantity: number;
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  freeShippingRemaining: number;
  promoApplied: boolean;
}

export interface PaymentProof {
  url: string;
  publicId: string;
  fileName: string;
  uploadedAt: string;
  momoReference?: string;
  storage: 'cloudinary' | 'local-preview';
}

export interface CheckoutForm {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  momoNumber: string;
  cardLastFour: string;
  notes: string;
}

export interface OrderReceipt {
  orderNumber: string;
  verificationCode: string;
  createdAt: string;
  status: OrderStatus;
  paymentStatus: PaymentVerificationStatus;
  verifiedAt?: string;
  verifiedBy?: string;
  certificateAssignedAt?: string;
  certificateAssignedBy?: string;
  whatsappSentAt?: string;
  accountId?: string;
  paymentProof?: PaymentProof;
  customer: CheckoutForm;
  items: CartItem[];
  totals: CartTotals;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  sender: 'customer' | 'admin';
  senderName: string;
  customerPhone?: string;
  customerContact?: string;
  accountId?: string;
  text: string;
  createdAt: string;
}

export interface CustomerAccount {
  id: string;
  fullName: string;
  contact: string;
  email: string;
  phone: string;
  country: string;
  createdAt: string;
}

export type NotificationAudience = 'admin' | 'customer';

export interface AdminNotification {
  id: string;
  audience?: NotificationAudience;
  targetAccountId?: string;
  targetThreadId?: string;
  targetContact?: string;
  type:
    | 'order'
    | 'chat'
    | 'account'
    | 'payment'
    | 'proof_uploaded'
    | 'certificate_assigned'
    | 'status_update';
  title: string;
  body: string;
  orderNumber?: string;
  threadId?: string;
  createdAt: string;
  read: boolean;
}

export interface AdminAccount {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface AdminAuthStatus {
  adminCount: number;
  registrationEnabled: boolean;
}

export interface StoreSettings {
  brandName: string;
  phone: string;
  whatsappNumber: string;
  websiteUrl: string;
  promoCode: string;
  location: string;
  adminRegistrationEnabled: boolean;
}
