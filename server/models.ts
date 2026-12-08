import mongoose, { Model, Schema } from 'mongoose';
import {
  AdminNotification,
  ChatMessage,
  OrderReceipt,
  Product,
  StoreSettings,
} from '../src/types/shop';
import type { StoredAdminRecord, StoredCustomerRecord } from './persistence';

export const REGISTERED_MODEL_NAMES = [
  'Admin',
  'Customer',
  'Product',
  'Order',
  'ChatMessage',
  'Notification',
  'StoreSettings',
] as const;

const AdminSchema = new Schema<StoredAdminRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { versionKey: false, timestamps: true }
);

const CustomerSchema = new Schema<StoredCustomerRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true },
    contact: { type: String, required: true, trim: true, index: true },
    email: { type: String, trim: true },
    phone: { type: String, trim: true },
    country: { type: String, required: true, trim: true, default: 'Rwanda' },
    passwordHash: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { versionKey: false, timestamps: true }
);

const ProductSchema = new Schema<Product>(
  {
    id: { type: String, required: true, unique: true, index: true },
    sku: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    subtitle: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['sneakers', 'boots', 'loafers', 'accessories'],
      required: true,
    },
    gender: {
      type: String,
      enum: ['men', 'women', 'unisex'],
      required: true,
    },
    price: { type: Number, required: true, min: 1 },
    compareAtPrice: { type: Number, min: 0 },
    colorway: { type: String, required: true, trim: true },
    colorGroup: { type: String, trim: true },
    material: { type: String, required: true, trim: true },
    sole: { type: String, required: true, trim: true },
    heelHeight: { type: String, trim: true },
    soleThickness: { type: String, trim: true },
    fitNote: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    image: { type: String, required: true, trim: true },
    gallery: { type: [String], default: [] },
    sizes: { type: [Number], default: [] },
    tag: { type: String, trim: true },
  },
  { versionKey: false, timestamps: true }
);

const OrderItemSchema = new Schema(
  {
    product: { type: ProductSchema, _id: false, required: true },
    size: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const OrderSchema = new Schema<OrderReceipt>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    verificationCode: { type: String, required: true, index: true },
    accountId: { type: String, index: true },
    createdAt: { type: String, required: true },
    paymentStatus: {
      type: String,
      enum: ['unverified', 'verified', 'flagged'],
      default: 'unverified',
      required: true,
    },
    status: {
      type: String,
      enum: [
        'pending_verification',
        'payment_verified',
        'dispatched',
        'delivered',
        'cancelled',
      ],
      default: 'pending_verification',
      required: true,
    },
    verifiedAt: { type: String },
    verifiedBy: { type: String },
    certificateAssignedAt: { type: String },
    certificateAssignedBy: { type: String },
    whatsappSentAt: { type: String },
    paymentProof: {
      type: {
        url: { type: String, required: true },
        publicId: { type: String, default: '' },
        fileName: { type: String, required: true },
        uploadedAt: { type: String, required: true },
        momoReference: { type: String },
        storage: {
          type: String,
          enum: ['cloudinary', 'local-preview'],
          required: true,
        },
      },
      _id: false,
      default: undefined,
    },
    customer: {
      type: {
        fullName: { type: String, required: true },
        email: { type: String, required: true },
        phone: { type: String, required: true },
        address: { type: String, required: true },
        city: { type: String, required: true },
        country: { type: String, required: true },
        postalCode: { type: String, default: '' },
        paymentMethod: {
          type: String,
          enum: ['card', 'momo', 'cod'],
          default: 'momo',
        },
        momoNumber: { type: String, default: '' },
        cardLastFour: { type: String, default: '' },
        notes: { type: String, default: '' },
      },
      _id: false,
      required: true,
    },
    items: { type: [OrderItemSchema], required: true, default: [] },
    totals: {
      type: {
        itemCount: { type: Number, required: true },
        subtotal: { type: Number, required: true },
        discount: { type: Number, required: true },
        shipping: { type: Number, required: true },
        total: { type: Number, required: true },
        freeShippingRemaining: { type: Number, required: true },
        promoApplied: { type: Boolean, required: true },
      },
      _id: false,
      required: true,
    },
  },
  { versionKey: false, timestamps: true }
);

const ChatMessageSchema = new Schema<ChatMessage>(
  {
    id: { type: String, required: true, unique: true, index: true },
    threadId: { type: String, required: true, index: true },
    sender: { type: String, enum: ['customer', 'admin'], required: true },
    senderName: { type: String, required: true },
    customerPhone: { type: String },
    customerContact: { type: String },
    accountId: { type: String, index: true },
    text: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { versionKey: false, timestamps: true }
);

const NotificationSchema = new Schema<AdminNotification>(
  {
    id: { type: String, required: true, unique: true, index: true },
    audience: { type: String, enum: ['admin', 'customer'], default: 'admin' },
    targetAccountId: { type: String },
    targetThreadId: { type: String },
    targetContact: { type: String },
    orderNumber: { type: String },
    threadId: { type: String },
    type: {
      type: String,
      enum: [
        'order',
        'chat',
        'payment',
        'account',
        'proof_uploaded',
        'certificate_assigned',
        'status_update',
      ],
      required: true,
    },
    title: { type: String, required: true },
    body: { type: String, required: true },
    createdAt: { type: String, required: true },
    read: { type: Boolean, default: false },
  },
  { versionKey: false, timestamps: true }
);

interface StoreSettingsDocument extends StoreSettings {
  key: string;
}

const StoreSettingsSchema = new Schema<StoreSettingsDocument>(
  {
    key: { type: String, required: true, unique: true, default: 'singleton' },
    brandName: { type: String, required: true },
    phone: { type: String, required: true },
    whatsappNumber: { type: String, required: true },
    websiteUrl: { type: String, required: true },
    promoCode: { type: String, required: true },
    location: { type: String, required: true },
    adminRegistrationEnabled: { type: Boolean, default: true },
  },
  { versionKey: false, timestamps: true }
);

function getOrCreateModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema);
}

export const AdminModel = getOrCreateModel<StoredAdminRecord>('Admin', AdminSchema);
export const CustomerModel = getOrCreateModel<StoredCustomerRecord>(
  'Customer',
  CustomerSchema
);
export const ProductModel = getOrCreateModel<Product>('Product', ProductSchema);
export const OrderModel = getOrCreateModel<OrderReceipt>('Order', OrderSchema);
export const ChatMessageModel = getOrCreateModel<ChatMessage>(
  'ChatMessage',
  ChatMessageSchema
);
export const NotificationModel = getOrCreateModel<AdminNotification>(
  'Notification',
  NotificationSchema
);
export const StoreSettingsModel = getOrCreateModel<StoreSettingsDocument>(
  'StoreSettings',
  StoreSettingsSchema
);

export function stripMongoInternalFields<T extends Record<string, unknown>>(
  doc: T
): T {
  const { _id, __v, createdAt: _createdAtTs, updatedAt: _updatedAtTs, ...rest } =
    doc as Record<string, unknown>;
  // Preserve domain `createdAt` string if present
  if (typeof doc.createdAt === 'string') {
    rest.createdAt = doc.createdAt;
  }
  void _id;
  void __v;
  void _createdAtTs;
  void _updatedAtTs;
  return rest as T;
}

export function sanitizeNoSqlInput(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sanitizeNoSqlInput);
  }
  if (value && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      clean[k] = sanitizeNoSqlInput(v);
    }
    return clean;
  }
  return value;
}
