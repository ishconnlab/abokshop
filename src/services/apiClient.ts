import axios from 'axios';
import {
  AdminAccount,
  AdminAuthStatus,
  AdminNotification,
  ChatMessage,
  CustomerAccount,
  OrderReceipt,
  OrderStatus,
  PaymentProof,
  Product,
  StoreSettings,
} from '../types/shop';

// Bearer tokens held strictly in JS memory (never written to localStorage/sessionStorage)
let adminBearerToken: string | null = null;
let customerBearerToken: string | null = null;

export function getAdminToken(): string | null {
  return adminBearerToken;
}

export function getCustomerToken(): string | null {
  return customerBearerToken;
}

export function clearAdminToken(): void {
  adminBearerToken = null;
}

export function clearCustomerToken(): void {
  customerBearerToken = null;
}

export interface ApiHealthPayload {
  ok: boolean;
  databaseEngine: 'mongodb' | 'local-store';
  mongoConnected: boolean;
  models: string[];
  productsCount: number;
  ordersCount: number;
  adminsCount: number;
  customersCount: number;
  adminRegistrationEnabled: boolean;
  cloudinaryConfigured: boolean;
}

export interface BootstrapPayload {
  products: Product[];
  settings: StoreSettings;
  adminAuthStatus: AdminAuthStatus;
  adminUser: AdminAccount | null;
  customerUser: CustomerAccount | null;
  orders: OrderReceipt[];
  chatMessages: ChatMessage[];
  notifications: AdminNotification[];
}

export interface AdminAuthPayload {
  token: string;
  admin: AdminAccount;
  orders: OrderReceipt[];
  chatMessages: ChatMessage[];
  accounts: CustomerAccount[];
  notifications: AdminNotification[];
  products: Product[];
  settings: StoreSettings;
  adminAuthStatus: AdminAuthStatus;
}

export interface CustomerAuthPayload {
  token: string;
  account: CustomerAccount;
  orders: OrderReceipt[];
  chatMessages: ChatMessage[];
  notifications: AdminNotification[];
  products: Product[];
  settings: StoreSettings;
  adminAuthStatus: AdminAuthStatus;
}

export type AuthRoleHint = 'admin' | 'customer' | 'auto';

const configuredApiBaseUrl =
  typeof import.meta.env === 'undefined'
    ? ''
    : import.meta.env.VITE_API_BASE_URL?.trim() || '';

export const API_BASE_URL = (
  configuredApiBaseUrl || 'https://abokshop.onrender.com'
).replace(/\/+$/, '');

export const apiHttp = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

function toApiError(err: unknown): Error {
  if (axios.isAxiosError(err)) {
    const serverErr = (
      err.response?.data as { error?: string } | undefined
    )?.error;
    if (serverErr) return new Error(serverErr);
    if (!err.response) {
      return new Error('Network connection interrupted. Please retry.');
    }
    return new Error(`Request failed (${err.response.status}).`);
  }
  return err instanceof Error ? err : new Error('Request failed.');
}

function resolveTokenForRole(role?: AuthRoleHint): string | null {
  if (role === 'admin') return adminBearerToken;
  if (role === 'customer') return customerBearerToken;
  if (role === 'auto') return adminBearerToken || customerBearerToken;
  return null;
}

async function apiRequest<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    role?: AuthRoleHint;
  } = {}
): Promise<T> {
  const token = resolveTokenForRole(options.role);
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await apiHttp.request<{
      ok?: boolean;
      data?: T;
      error?: string;
    }>({
      url,
      method: options.method || 'GET',
      data: options.body,
      headers,
    });

    const payload = response.data;
    if (!payload || payload.ok === false) {
      throw new Error(payload?.error || 'Unexpected server response.');
    }

    return payload.data as T;
  } catch (err) {
    throw toApiError(err);
  }
}

// Public & Read APIs via Axios + Express
export async function apiFetchHealth(): Promise<ApiHealthPayload> {
  try {
    const response = await apiHttp.get<ApiHealthPayload>('/api/health');
    return response.data;
  } catch (err) {
    throw toApiError(err);
  }
}

export function fetchBootstrapState(
  guestThreadId?: string,
  role: AuthRoleHint = 'auto'
): Promise<BootstrapPayload> {
  const qs = guestThreadId
    ? `?guestThreadId=${encodeURIComponent(guestThreadId)}`
    : '';
  return apiRequest<BootstrapPayload>(`/api/bootstrap${qs}`, { role });
}

export function apiFetchProducts(): Promise<Product[]> {
  return apiRequest<Product[]>('/api/products');
}

export function apiFetchProductById(id: string): Promise<Product> {
  return apiRequest<Product>(`/api/products/${encodeURIComponent(id)}`);
}

export function apiFetchSettings(): Promise<StoreSettings> {
  return apiRequest<StoreSettings>('/api/settings');
}

export function apiFetchOrders(
  role: AuthRoleHint = 'auto'
): Promise<OrderReceipt[]> {
  return apiRequest<OrderReceipt[]>('/api/orders', { role });
}

export function apiFetchChats(
  guestThreadId?: string,
  role: AuthRoleHint = 'auto'
): Promise<ChatMessage[]> {
  const qs = guestThreadId
    ? `?guestThreadId=${encodeURIComponent(guestThreadId)}`
    : '';
  return apiRequest<ChatMessage[]>(`/api/chats${qs}`, { role });
}

export function apiFetchNotifications(
  guestThreadId?: string,
  role: AuthRoleHint = 'auto'
): Promise<AdminNotification[]> {
  const qs = guestThreadId
    ? `?guestThreadId=${encodeURIComponent(guestThreadId)}`
    : '';
  return apiRequest<AdminNotification[]>(`/api/notifications${qs}`, {
    role,
  });
}

export interface PaymentProofUploadPayload {
  url: string;
  publicId: string;
  fileName: string;
  uploadedAt: string;
  momoReference?: string;
  storage: 'cloudinary' | 'local-preview';
}

export async function apiUploadProof(input: {
  dataUrl: string;
  fileName: string;
  orderNumber?: string;
  momoReference?: string;
}): Promise<PaymentProofUploadPayload> {
  try {
    const response = await apiHttp.post<PaymentProofUploadPayload>(
      '/api/upload-proof',
      input
    );
    if (!response.data?.url) {
      throw new Error('Unexpected payment proof upload response.');
    }
    return response.data;
  } catch (err) {
    throw toApiError(err);
  }
}

export function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  return apiRequest<AdminAuthStatus>('/api/auth/admin/status');
}

export async function registerAdminAccount(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<AdminAuthPayload> {
  const data = await apiRequest<AdminAuthPayload>('/api/auth/admin/register', {
    method: 'POST',
    body: input,
  });
  adminBearerToken = data.token;
  return data;
}

export async function loginAdminAccount(input: {
  email: string;
  password: string;
}): Promise<AdminAuthPayload> {
  const data = await apiRequest<AdminAuthPayload>('/api/auth/admin/login', {
    method: 'POST',
    body: input,
  });
  adminBearerToken = data.token;
  return data;
}

export async function logoutAdminAccount(): Promise<void> {
  try {
    if (adminBearerToken) {
      await apiRequest('/api/auth/admin/logout', {
        method: 'POST',
        role: 'admin',
      });
    }
  } finally {
    adminBearerToken = null;
  }
}

export async function registerCustomerAccount(input: {
  fullName: string;
  contact: string;
  country: string;
  password: string;
}): Promise<CustomerAuthPayload> {
  const data = await apiRequest<CustomerAuthPayload>(
    '/api/auth/customer/register',
    {
      method: 'POST',
      body: input,
    }
  );
  customerBearerToken = data.token;
  return data;
}

export async function loginCustomerAccount(input: {
  contact: string;
  password: string;
}): Promise<CustomerAuthPayload> {
  const data = await apiRequest<CustomerAuthPayload>(
    '/api/auth/customer/login',
    {
      method: 'POST',
      body: input,
    }
  );
  customerBearerToken = data.token;
  return data;
}

export async function logoutCustomerAccount(): Promise<void> {
  try {
    if (customerBearerToken) {
      await apiRequest('/api/auth/customer/logout', {
        method: 'POST',
        role: 'customer',
      });
    }
  } finally {
    customerBearerToken = null;
  }
}

export function apiCreateProduct(product: Product): Promise<Product> {
  return apiRequest<Product>('/api/admin/products', {
    method: 'POST',
    role: 'admin',
    body: product,
  });
}

export function apiUpdateProduct(product: Product): Promise<Product> {
  return apiRequest<Product>(
    `/api/admin/products/${encodeURIComponent(product.id)}`,
    {
      method: 'PUT',
      role: 'admin',
      body: product,
    }
  );
}

export function apiDeleteProduct(productId: string): Promise<void> {
  return apiRequest<void>(
    `/api/admin/products/${encodeURIComponent(productId)}`,
    {
      method: 'DELETE',
      role: 'admin',
    }
  );
}

export function apiUpdateSettings(
  partial: Partial<StoreSettings>
): Promise<StoreSettings> {
  return apiRequest<StoreSettings>('/api/admin/settings', {
    method: 'PATCH',
    role: 'admin',
    body: partial,
  });
}

export function apiResetAdminData(): Promise<{
  orders: OrderReceipt[];
  chatMessages: ChatMessage[];
  products: Product[];
  settings: StoreSettings;
  notifications: AdminNotification[];
}> {
  return apiRequest('/api/admin/reset', {
    method: 'POST',
    role: 'admin',
  });
}

export function apiCreateOrder(
  order: OrderReceipt,
  role: 'admin' | 'customer'
): Promise<OrderReceipt> {
  return apiRequest<OrderReceipt>('/api/orders', {
    method: 'POST',
    role,
    body: order,
  });
}

export function apiAttachPaymentProof(
  orderNumber: string,
  paymentProof: PaymentProof
): Promise<OrderReceipt> {
  return apiRequest<OrderReceipt>(
    `/api/orders/${encodeURIComponent(orderNumber)}/proof`,
    {
      method: 'PATCH',
      role: 'customer',
      body: paymentProof,
    }
  );
}

export function apiClaimCustomerOrder(
  orderNumber: string
): Promise<OrderReceipt> {
  return apiRequest<OrderReceipt>('/api/orders/claim', {
    method: 'POST',
    role: 'customer',
    body: { orderNumber },
  });
}

export function apiVerifyOrderByCode(code: string): Promise<OrderReceipt> {
  return apiRequest<OrderReceipt>(
    `/api/orders/verify/${encodeURIComponent(code)}`
  );
}

export function apiAdminUpdateOrderStatus(
  orderNumber: string,
  status: OrderStatus
): Promise<OrderReceipt> {
  return apiRequest<OrderReceipt>(
    `/api/admin/orders/${encodeURIComponent(orderNumber)}/status`,
    {
      method: 'PATCH',
      role: 'admin',
      body: { status },
    }
  );
}

export function apiAdminVerifyOrder(
  orderNumber: string
): Promise<OrderReceipt> {
  return apiRequest<OrderReceipt>(
    `/api/admin/orders/${encodeURIComponent(orderNumber)}/verify`,
    {
      method: 'POST',
      role: 'admin',
    }
  );
}

export function apiAdminMarkWhatsapp(
  orderNumber: string
): Promise<OrderReceipt> {
  return apiRequest<OrderReceipt>(
    `/api/admin/orders/${encodeURIComponent(orderNumber)}/whatsapp`,
    {
      method: 'POST',
      role: 'admin',
    }
  );
}

export function apiAdminDeleteOrder(orderNumber: string): Promise<void> {
  return apiRequest<void>(
    `/api/admin/orders/${encodeURIComponent(orderNumber)}`,
    {
      method: 'DELETE',
      role: 'admin',
    }
  );
}

export function apiSendChatMessage(input: {
  id?: string;
  threadId: string;
  sender: 'customer' | 'admin';
  senderName: string;
  customerPhone?: string;
  customerContact?: string;
  text: string;
}): Promise<ChatMessage> {
  return apiRequest<ChatMessage>('/api/chats', {
    method: 'POST',
    role: input.sender === 'admin' ? 'admin' : 'customer',
    body: input,
  });
}

export function apiMarkNotificationRead(
  id: string,
  role: 'admin' | 'customer'
): Promise<void> {
  return apiRequest<void>(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: 'POST',
    role,
  });
}

export function apiMarkAllNotificationsRead(
  audience: 'admin' | 'customer',
  threadId?: string
): Promise<void> {
  return apiRequest<void>('/api/notifications/read-all', {
    method: 'POST',
    role: audience,
    body: { audience, threadId },
  });
}
