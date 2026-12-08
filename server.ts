import 'dotenv/config';
import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import {
  AdminNotification,
  ChatMessage,
  CustomerAccount,
  OrderReceipt,
  OrderStatus,
  PaymentProof,
  Product,
  StoreSettings,
} from './src/types/shop';
import {
  normalizeDigits,
  splitAccountContact,
  validateAccountRegistration,
} from './src/utils/accountLogic';
import {
  extractBearerToken,
  hashPassword,
  ServerSessionRecord,
  SessionStore,
  validateEmailAddress,
  validatePasswordStrength,
  verifyPassword,
} from './server/authLogic';
import {
  createDefaultDatabase,
  getDatabaseRuntimeInfo,
  initDatabase,
  loadDatabase,
  PersistedDatabase,
  saveDatabase,
  StoredAdminRecord,
  StoredCustomerRecord,
  toPublicAdmin,
  toPublicCustomer,
} from './server/persistence';
import { sanitizeNoSqlInput } from './server/models';
import {
  getAdminScopedNotifications,
  getCustomerScopedChats,
  getCustomerScopedNotifications,
  getCustomerScopedOrders,
  isOrderOwnedByCustomer,
} from './server/scopeHelpers';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

const PROOFS_DIR = path.resolve(process.cwd(), '.aboki-data', 'proofs');
const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const ALLOWED_ORDER_STATUSES: OrderStatus[] = [
  'pending_verification',
  'payment_verified',
  'dispatched',
  'delivered',
  'cancelled',
];

interface AuthenticatedRequest extends Request {
  session?: ServerSessionRecord;
}

interface SocketMeta {
  role: 'guest' | 'customer' | 'admin';
  userId?: string;
  guestThreadId?: string;
}

const sessions = new SessionStore();
let db: PersistedDatabase = loadDatabase();

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function nowDateTimeLabel(): string {
  return new Date().toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function nowDateLabel(): string {
  return new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function createNotification(
  type: AdminNotification['type'],
  title: string,
  body: string,
  options?: {
    audience?: 'admin' | 'customer';
    targetAccountId?: string;
    targetThreadId?: string;
    targetContact?: string;
    orderNumber?: string;
    threadId?: string;
  }
): AdminNotification {
  return {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    audience: options?.audience || 'admin',
    targetAccountId: options?.targetAccountId,
    targetThreadId: options?.targetThreadId,
    targetContact: options?.targetContact,
    orderNumber: options?.orderNumber,
    threadId: options?.threadId,
    type,
    title,
    body,
    createdAt: nowTimeLabel(),
    read: false,
  };
}

function isConfiguredEnv(val?: string): val is string {
  return Boolean(val && val.trim().length > 0 && !val.startsWith('MY_'));
}

function hasCloudinaryConfig(): boolean {
  return (
    isConfiguredEnv(process.env.CLOUDINARY_CLOUD_NAME) &&
    ((isConfiguredEnv(process.env.CLOUDINARY_API_KEY) &&
      isConfiguredEnv(process.env.CLOUDINARY_API_SECRET)) ||
      isConfiguredEnv(process.env.CLOUDINARY_UPLOAD_PRESET))
  );
}

async function uploadToCloudinary(params: {
  buffer: Buffer;
  mime: string;
  fileName: string;
  orderNumber?: string;
}): Promise<{ secureUrl: string; publicId: string }> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || '';
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() || '';
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || '';
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET?.trim() || '';

  if (!/^[a-zA-Z0-9_-]+$/.test(cloudName)) {
    throw new Error('Invalid Cloudinary cloud name configuration.');
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
  const folder = 'aboki-payment-proofs';
  const cleanOrder = (params.orderNumber || 'checkout').replace(
    /[^a-zA-Z0-9_-]/g,
    ''
  );
  const publicId = `${cleanOrder}-${Date.now()}`;
  const blob = new Blob([new Uint8Array(params.buffer)], { type: params.mime });

  const formData = new FormData();
  formData.append('file', blob, params.fileName);

  if (isConfiguredEnv(apiKey) && isConfiguredEnv(apiSecret)) {
    const timestamp = Math.floor(Date.now() / 1000);
    const toSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(toSign).digest('hex');

    formData.append('api_key', apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('folder', folder);
    formData.append('public_id', publicId);
    formData.append('signature', signature);
  } else if (isConfiguredEnv(uploadPreset)) {
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', folder);
    formData.append('public_id', publicId);
  } else {
    throw new Error('Cloudinary credentials missing.');
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  const json = (await res.json()) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!res.ok || !json.secure_url) {
    throw new Error(json.error?.message || 'Cloudinary upload rejected.');
  }

  return {
    secureUrl: json.secure_url,
    publicId: json.public_id || publicId,
  };
}

function attachSession(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  const token = extractBearerToken(req.headers.authorization);
  req.session = sessions.verify(token) || undefined;
  next();
}

function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  if (!req.session || req.session.role !== 'admin') {
    return res.status(401).json({
      ok: false,
      error: 'Admin authentication required.',
    });
  }
  next();
}

function requireCustomer(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  if (!req.session || req.session.role !== 'customer') {
    return res.status(401).json({
      ok: false,
      error: 'Customer authentication required.',
    });
  }
  next();
}

function findCustomerByContact(
  contactInput: string
): StoredCustomerRecord | undefined {
  const trimmed = contactInput.trim();
  const lower = trimmed.toLowerCase();
  const digits = normalizeDigits(trimmed);
  return db.customers.find((c) => {
    if (c.contact.trim().toLowerCase() === lower) return true;
    if (c.email && c.email.trim().toLowerCase() === lower) return true;
    if (digits.length >= 8 && c.phone) {
      return normalizeDigits(c.phone).endsWith(digits.slice(-8));
    }
    return false;
  });
}

function buildAdminSnapshot() {
  return {
    orders: db.orders,
    chatMessages: db.chatMessages,
    accounts: db.customers.map(toPublicCustomer),
    notifications: getAdminScopedNotifications(db),
    products: db.products,
    settings: db.settings,
    adminAuthStatus: {
      adminCount: db.admins.length,
      registrationEnabled: db.settings.adminRegistrationEnabled,
    },
  };
}

function buildCustomerSnapshot(
  account: CustomerAccount | null,
  guestThreadId?: string
) {
  return {
    orders: getCustomerScopedOrders(db, account),
    chatMessages: getCustomerScopedChats(db, account, guestThreadId),
    notifications: getCustomerScopedNotifications(db, account, guestThreadId),
    products: db.products,
    settings: db.settings,
    adminAuthStatus: {
      adminCount: db.admins.length,
      registrationEnabled: db.settings.adminRegistrationEnabled,
    },
  };
}

export async function createServerApp(options?: { listen?: boolean }) {
  db = await initDatabase();
  if (process.env.NODE_ENV === 'production' && !hasCloudinaryConfig()) {
    throw new Error(
      'Cloudinary credentials must be configured for production payment proof uploads.'
    );
  }

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '8mb' }));

  const allowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use((req, res, next) => {
    const origin = req.get('origin');
    if (!origin) return next();

    let originHost = '';
    try {
      originHost = new URL(origin).host;
    } catch {
      return res.status(403).json({ ok: false, error: 'Origin not allowed.' });
    }

    const isSameHost = originHost === req.get('host');
    const isLocalDevelopment =
      process.env.NODE_ENV !== 'production' &&
      /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(originHost);
    if (!isSameHost && !isLocalDevelopment && !allowedOrigins.includes(origin)) {
      return res.status(403).json({ ok: false, error: 'Origin not allowed.' });
    }

    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Authorization, Content-Type, X-Requested-With'
    );
    res.setHeader('Access-Control-Max-Age', '86400');
    res.vary('Origin');

    if (req.method === 'OPTIONS') return res.status(204).end();
    next();
  });

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeNoSqlInput(req.body);
    }
    next();
  });

  app.use(attachSession);
  app.use('/api/admin', requireAdmin);

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  const socketMeta = new WeakMap<WebSocket, SocketMeta>();

  const sendToSocket = (ws: WebSocket, payload: unknown) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const broadcastPublic = (payload: unknown) => {
    const encoded = JSON.stringify(payload);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(encoded);
      }
    }
  };

  const broadcastToAdmins = (payload: unknown) => {
    const encoded = JSON.stringify(payload);
    for (const client of wss.clients) {
      const meta = socketMeta.get(client);
      if (client.readyState === WebSocket.OPEN && meta?.role === 'admin') {
        client.send(encoded);
      }
    }
  };

  const broadcastOrderUpdate = (
    eventType: 'order:created' | 'order:updated',
    order: OrderReceipt
  ) => {
    const encoded = JSON.stringify({ type: eventType, payload: order });
    for (const client of wss.clients) {
      if (client.readyState !== WebSocket.OPEN) continue;
      const meta = socketMeta.get(client);
      if (!meta) continue;
      if (meta.role === 'admin') {
        client.send(encoded);
      } else if (meta.role === 'customer' && meta.userId) {
        const cust = db.customers.find((c) => c.id === meta.userId);
        if (cust && isOrderOwnedByCustomer(order, toPublicCustomer(cust))) {
          client.send(encoded);
        }
      }
    }
  };

  const broadcastChatMessage = (chatEntry: ChatMessage) => {
    const encoded = JSON.stringify({ type: 'chat:message', payload: chatEntry });
    for (const client of wss.clients) {
      if (client.readyState !== WebSocket.OPEN) continue;
      const meta = socketMeta.get(client);
      if (!meta) continue;
      if (meta.role === 'admin') {
        client.send(encoded);
      } else if (
        (meta.role === 'customer' &&
          meta.userId &&
          (chatEntry.accountId === meta.userId ||
            chatEntry.threadId === meta.userId)) ||
        (meta.guestThreadId && chatEntry.threadId === meta.guestThreadId)
      ) {
        client.send(encoded);
      }
    }
  };

  const broadcastNotification = (notif: AdminNotification) => {
    const encoded = JSON.stringify({ type: 'notification:new', payload: notif });
    for (const client of wss.clients) {
      if (client.readyState !== WebSocket.OPEN) continue;
      const meta = socketMeta.get(client);
      if (!meta) continue;
      if (notif.audience !== 'customer') {
        if (meta.role === 'admin') {
          client.send(encoded);
        }
        continue;
      }
      if (meta.role === 'customer' && meta.userId) {
        const cust = db.customers.find((c) => c.id === meta.userId);
        const scoped = getCustomerScopedNotifications(
          { ...db, notifications: [notif] },
          cust ? toPublicCustomer(cust) : null,
          meta.guestThreadId
        );
        if (scoped.length > 0) {
          client.send(encoded);
        }
      } else if (
        meta.guestThreadId &&
        notif.targetThreadId === meta.guestThreadId
      ) {
        client.send(encoded);
      }
    }
  };

  // ========================
  // HEALTH & BOOTSTRAP ROUTES
  // ========================
  app.get('/api/health', (_req, res) => {
    const dbRuntime = getDatabaseRuntimeInfo();
    res.json({
      ok: true,
      databaseEngine: dbRuntime.engine,
      mongoConnected: dbRuntime.mongoConnected,
      models: dbRuntime.models,
      productsCount: db.products.length,
      ordersCount: db.orders.length,
      adminsCount: db.admins.length,
      customersCount: db.customers.length,
      adminRegistrationEnabled: db.settings.adminRegistrationEnabled,
      cloudinaryConfigured: hasCloudinaryConfig(),
    });
  });

  app.get('/api/bootstrap', (req: AuthenticatedRequest, res) => {
    const guestThreadId =
      typeof req.query.guestThreadId === 'string'
        ? req.query.guestThreadId.trim()
        : undefined;

    const adminRecord =
      req.session?.role === 'admin'
        ? db.admins.find((a) => a.id === req.session?.userId) || null
        : null;
    const customerRecord =
      req.session?.role === 'customer'
        ? db.customers.find((c) => c.id === req.session?.userId) || null
        : null;

    const publicCustomer = customerRecord
      ? toPublicCustomer(customerRecord)
      : null;

    res.json({
      ok: true,
      data: {
        products: db.products,
        settings: db.settings,
        adminAuthStatus: {
          adminCount: db.admins.length,
          registrationEnabled: db.settings.adminRegistrationEnabled,
        },
        adminUser: adminRecord ? toPublicAdmin(adminRecord) : null,
        customerUser: publicCustomer,
        orders: adminRecord
          ? db.orders
          : getCustomerScopedOrders(db, publicCustomer),
        chatMessages: adminRecord
          ? db.chatMessages
          : getCustomerScopedChats(db, publicCustomer, guestThreadId),
        notifications: adminRecord
          ? getAdminScopedNotifications(db)
          : getCustomerScopedNotifications(db, publicCustomer, guestThreadId),
      },
    });
  });

  // ========================
  // ADMIN AUTH ROUTES
  // ========================
  app.get('/api/auth/admin/status', (_req, res) => {
    res.json({
      ok: true,
      data: {
        adminCount: db.admins.length,
        registrationEnabled: db.settings.adminRegistrationEnabled,
      },
    });
  });

  app.get('/api/auth/admin/me', requireAdmin, (req: AuthenticatedRequest, res) => {
    const admin = db.admins.find((a) => a.id === req.session?.userId);
    if (!admin) {
      return res.status(401).json({ ok: false, error: 'Session expired.' });
    }
    return res.json({
      ok: true,
      data: {
        admin: toPublicAdmin(admin),
        ...buildAdminSnapshot(),
      },
    });
  });

  app.post('/api/auth/admin/register', (req, res) => {
    if (!db.settings.adminRegistrationEnabled) {
      return res.status(403).json({
        ok: false,
        error:
          'Admin registration is currently disabled by an existing administrator. Please sign in.',
      });
    }

    const body = (req.body || {}) as {
      fullName?: string;
      email?: string;
      password?: string;
    };
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (fullName.length < 2) {
      return res.status(400).json({
        ok: false,
        error: 'Enter an administrator full name (at least 2 characters).',
      });
    }
    if (!validateEmailAddress(email)) {
      return res.status(400).json({
        ok: false,
        error: 'Enter a valid administrator email address.',
      });
    }
    const pwdErr = validatePasswordStrength(password);
    if (pwdErr) {
      return res.status(400).json({ ok: false, error: pwdErr });
    }

    if (db.admins.some((a) => a.email.toLowerCase() === email)) {
      return res.status(409).json({
        ok: false,
        error: 'An admin account with this email already exists. Please sign in.',
      });
    }

    const newAdmin: StoredAdminRecord = {
      id: `adm-${crypto.randomUUID().slice(0, 8)}`,
      fullName,
      email,
      passwordHash: hashPassword(password),
      createdAt: nowDateLabel(),
    };

    db.admins.push(newAdmin);
    saveDatabase(db);

    const { token } = sessions.issue({
      role: 'admin',
      userId: newAdmin.id,
      email: newAdmin.email,
    });

    broadcastPublic({
      type: 'admin_status:synced',
      payload: {
        adminCount: db.admins.length,
        registrationEnabled: db.settings.adminRegistrationEnabled,
      },
    });

    return res.status(201).json({
      ok: true,
      data: {
        token,
        admin: toPublicAdmin(newAdmin),
        ...buildAdminSnapshot(),
      },
    });
  });

  app.post('/api/auth/admin/login', (req, res) => {
    const body = (req.body || {}) as { email?: string; password?: string };
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!validateEmailAddress(email) || !password) {
      return res.status(400).json({
        ok: false,
        error: 'Enter your administrator email and password.',
      });
    }

    const admin = db.admins.find((a) => a.email.toLowerCase() === email);
    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      return res.status(401).json({
        ok: false,
        error: 'Invalid administrator email or password.',
      });
    }

    const { token } = sessions.issue({
      role: 'admin',
      userId: admin.id,
      email: admin.email,
    });

    return res.json({
      ok: true,
      data: {
        token,
        admin: toPublicAdmin(admin),
        ...buildAdminSnapshot(),
      },
    });
  });

  app.post('/api/auth/admin/logout', (req, res) => {
    const token = extractBearerToken(req.headers.authorization);
    sessions.revoke(token);
    res.json({ ok: true });
  });

  // ========================
  // CUSTOMER AUTH ROUTES
  // ========================
  app.get(
    '/api/auth/customer/me',
    requireCustomer,
    (req: AuthenticatedRequest, res) => {
      const cust = db.customers.find((c) => c.id === req.session?.userId);
      if (!cust) {
        return res.status(401).json({ ok: false, error: 'Session expired.' });
      }
      const pub = toPublicCustomer(cust);
      return res.json({
        ok: true,
        data: {
          account: pub,
          ...buildCustomerSnapshot(pub),
        },
      });
    }
  );

  app.post('/api/auth/customer/register', (req, res) => {
    const body = (req.body || {}) as {
      fullName?: string;
      contact?: string;
      country?: string;
      password?: string;
    };
    const fullName = String(body.fullName || '').trim();
    const contact = String(body.contact || '').trim();
    const country = String(body.country || 'Rwanda').trim() || 'Rwanda';
    const password = typeof body.password === 'string' ? body.password : '';

    const validation = validateAccountRegistration({
      fullName,
      contact,
      country,
      password,
    });
    if (!validation.isValid) {
      const firstErr =
        Object.values(validation.errors)[0] ||
        'Please complete all required registration fields.';
      return res.status(400).json({
        ok: false,
        error: firstErr,
        errors: validation.errors,
      });
    }

    if (findCustomerByContact(contact)) {
      return res.status(409).json({
        ok: false,
        error:
          'An account with this email or phone already exists. Please sign in.',
      });
    }

    const { email, phone } = splitAccountContact(contact);
    const created: StoredCustomerRecord = {
      id: `acc-${crypto.randomUUID().slice(0, 8)}`,
      fullName,
      contact,
      email,
      phone,
      country,
      passwordHash: hashPassword(password),
      createdAt: nowDateLabel(),
    };

    db.customers.unshift(created);
    const notif = createNotification(
      'account',
      `New client account: ${created.fullName}`,
      `${created.contact} · ${created.country}`,
      { audience: 'admin' }
    );
    db.notifications.unshift(notif);
    saveDatabase(db);

    broadcastNotification(notif);

    const { token } = sessions.issue({
      role: 'customer',
      userId: created.id,
      contact: created.contact,
    });

    const pub = toPublicCustomer(created);
    return res.status(201).json({
      ok: true,
      data: {
        token,
        account: pub,
        ...buildCustomerSnapshot(pub),
      },
    });
  });

  app.post('/api/auth/customer/login', (req, res) => {
    const body = (req.body || {}) as { contact?: string; password?: string };
    const contact = String(body.contact || '').trim();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!contact || !password) {
      return res.status(400).json({
        ok: false,
        error: 'Enter your email or phone number and password.',
      });
    }

    const cust = findCustomerByContact(contact);
    if (!cust || !verifyPassword(password, cust.passwordHash)) {
      return res.status(401).json({
        ok: false,
        error: 'Invalid email/phone or password.',
      });
    }

    const { token } = sessions.issue({
      role: 'customer',
      userId: cust.id,
      contact: cust.contact,
    });

    const pub = toPublicCustomer(cust);
    return res.json({
      ok: true,
      data: {
        token,
        account: pub,
        ...buildCustomerSnapshot(pub),
      },
    });
  });

  app.post('/api/auth/customer/logout', (req, res) => {
    const token = extractBearerToken(req.headers.authorization);
    sessions.revoke(token);
    res.json({ ok: true });
  });

  // ========================
  // CATALOG ROUTES
  // ========================
  app.get('/api/products', (_req, res) => {
    res.json({ ok: true, data: db.products });
  });

  app.get('/api/products/:id', (req, res) => {
    const id = String(req.params.id || '').trim();
    const product = db.products.find((p) => p.id === id);
    if (!product) {
      return res.status(404).json({ ok: false, error: 'Product not found.' });
    }
    return res.json({ ok: true, data: product });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const product = req.body as Product;
    if (
      !product ||
      !product.name ||
      typeof product.price !== 'number' ||
      product.price <= 0
    ) {
      return res.status(400).json({
        ok: false,
        error: 'Valid product name and positive RWF price required.',
      });
    }
    const clean: Product = {
      ...product,
      id:
        product.id && typeof product.id === 'string'
          ? product.id.trim()
          : `prod-${Date.now()}`,
    };
    if (db.products.some((p) => p.id === clean.id)) {
      return res.status(409).json({
        ok: false,
        error: 'Product with this identifier already exists.',
      });
    }
    db.products = [clean, ...db.products];
    saveDatabase(db);
    broadcastPublic({ type: 'catalog:synced', payload: db.products });
    return res.status(201).json({ ok: true, data: clean });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const updated = req.body as Product;
    if (!updated || !updated.name || typeof updated.price !== 'number') {
      return res.status(400).json({
        ok: false,
        error: 'Valid product payload required.',
      });
    }
    const exists = db.products.some((p) => p.id === id);
    if (!exists) {
      return res.status(404).json({ ok: false, error: 'Product not found.' });
    }
    db.products = db.products.map((p) =>
      p.id === id ? { ...updated, id } : p
    );
    saveDatabase(db);
    broadcastPublic({ type: 'catalog:synced', payload: db.products });
    return res.json({
      ok: true,
      data: db.products.find((p) => p.id === id),
    });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const before = db.products.length;
    db.products = db.products.filter((p) => p.id !== id);
    if (db.products.length === before) {
      return res.status(404).json({ ok: false, error: 'Product not found.' });
    }
    saveDatabase(db);
    broadcastPublic({ type: 'catalog:synced', payload: db.products });
    return res.json({ ok: true });
  });

  // ========================
  // SETTINGS & RESET ROUTES
  // ========================
  app.get('/api/settings', (_req, res) => {
    res.json({ ok: true, data: db.settings });
  });

  app.patch('/api/admin/settings', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Partial<StoreSettings>;
    if (body.adminRegistrationEnabled === false && db.admins.length === 0) {
      return res.status(400).json({
        ok: false,
        error:
          'At least one admin account must exist before disabling admin registration.',
      });
    }

    db.settings = {
      ...db.settings,
      brandName:
        typeof body.brandName === 'string' && body.brandName.trim()
          ? body.brandName.trim()
          : db.settings.brandName,
      phone:
        typeof body.phone === 'string' && body.phone.trim()
          ? body.phone.trim()
          : db.settings.phone,
      whatsappNumber:
        typeof body.whatsappNumber === 'string' && body.whatsappNumber.trim()
          ? body.whatsappNumber.trim()
          : db.settings.whatsappNumber,
      websiteUrl:
        typeof body.websiteUrl === 'string' && body.websiteUrl.trim()
          ? body.websiteUrl.trim()
          : db.settings.websiteUrl,
      promoCode:
        typeof body.promoCode === 'string' && body.promoCode.trim()
          ? body.promoCode.trim().toUpperCase()
          : db.settings.promoCode,
      location:
        typeof body.location === 'string' && body.location.trim()
          ? body.location.trim()
          : db.settings.location,
      adminRegistrationEnabled:
        typeof body.adminRegistrationEnabled === 'boolean'
          ? body.adminRegistrationEnabled
          : db.settings.adminRegistrationEnabled,
    };
    saveDatabase(db);
    broadcastPublic({ type: 'settings:synced', payload: db.settings });
    broadcastPublic({
      type: 'admin_status:synced',
      payload: {
        adminCount: db.admins.length,
        registrationEnabled: db.settings.adminRegistrationEnabled,
      },
    });
    return res.json({ ok: true, data: db.settings });
  });

  app.post('/api/admin/reset', requireAdmin, (_req, res) => {
    const fresh = createDefaultDatabase();
    db.orders = fresh.orders;
    db.chatMessages = fresh.chatMessages;
    db.products = fresh.products;
    db.notifications = [];
    db.settings = {
      ...fresh.settings,
      adminRegistrationEnabled: db.settings.adminRegistrationEnabled,
    };
    saveDatabase(db);
    broadcastPublic({ type: 'catalog:synced', payload: db.products });
    broadcastPublic({ type: 'settings:synced', payload: db.settings });
    broadcastToAdmins({
      type: 'sync:init',
      payload: buildAdminSnapshot(),
    });
    return res.json({ ok: true, data: buildAdminSnapshot() });
  });

  // ========================
  // ORDERS ROUTES
  // ========================
  app.get('/api/orders', (req: AuthenticatedRequest, res) => {
    if (req.session?.role === 'admin') {
      return res.json({ ok: true, data: db.orders });
    }
    if (req.session?.role === 'customer') {
      const cust = db.customers.find((c) => c.id === req.session?.userId);
      const scoped = getCustomerScopedOrders(
        db,
        cust ? toPublicCustomer(cust) : null
      );
      return res.json({ ok: true, data: scoped });
    }
    return res.status(401).json({
      ok: false,
      error: 'Sign in to view your orders.',
    });
  });

  app.get('/api/orders/verify/:code', (req, res) => {
    const code = String(req.params.code || '')
      .trim()
      .toUpperCase();
    if (!code || code.length < 4) {
      return res.status(400).json({ ok: false, error: 'Invalid code.' });
    }
    const found = db.orders.find(
      (o) =>
        o.verificationCode.toUpperCase() === code ||
        o.orderNumber.toUpperCase() === code
    );
    if (!found) {
      return res.status(404).json({
        ok: false,
        error: 'Verification record not found.',
      });
    }
    return res.json({ ok: true, data: found });
  });

  app.post('/api/orders', (req: AuthenticatedRequest, res) => {
    const order = req.body as OrderReceipt;
    if (
      !order ||
      !order.orderNumber ||
      !order.customer?.fullName ||
      !Array.isArray(order.items) ||
      order.items.length === 0
    ) {
      return res.status(400).json({
        ok: false,
        error: 'Valid order details and at least one footwear item are required.',
      });
    }

    if (req.session?.role !== 'admin' && req.session?.role !== 'customer') {
      return res.status(401).json({
        ok: false,
        error: 'Please sign in or register an account before placing an order.',
      });
    }

    const sanitizedOrder: OrderReceipt = {
      ...order,
      accountId:
        req.session.role === 'customer'
          ? req.session.userId
          : order.accountId,
      status:
        req.session.role === 'admin'
          ? order.status
          : 'pending_verification',
      paymentStatus:
        req.session.role === 'admin' ? order.paymentStatus : 'unverified',
    };

    if (
      db.orders.some((o) => o.orderNumber === sanitizedOrder.orderNumber)
    ) {
      return res.status(409).json({
        ok: false,
        error: 'Order number already recorded.',
      });
    }

    db.orders.unshift(sanitizedOrder);
    const proofTag = sanitizedOrder.paymentProof
      ? ' · MoMo Proof Attached'
      : ' · Awaiting Proof';
    const notif = createNotification(
      'order',
      `New order #${sanitizedOrder.orderNumber}`,
      `${sanitizedOrder.customer.fullName} · RWF ${Math.round(
        sanitizedOrder.totals?.total || 0
      ).toLocaleString('en-US')}${proofTag}`,
      {
        audience: 'admin',
        orderNumber: sanitizedOrder.orderNumber,
      }
    );
    db.notifications.unshift(notif);
    saveDatabase(db);

    broadcastOrderUpdate('order:created', sanitizedOrder);
    broadcastNotification(notif);

    return res.status(201).json({ ok: true, data: sanitizedOrder });
  });

  app.patch(
    '/api/orders/:orderNumber/proof',
    (req: AuthenticatedRequest, res) => {
      if (!req.session) {
        return res.status(401).json({
          ok: false,
          error: 'Authentication required to upload order proof.',
        });
      }
      const orderNumber = String(req.params.orderNumber || '').trim();
      const paymentProof = req.body as PaymentProof;
      if (!paymentProof?.url) {
        return res.status(400).json({
          ok: false,
          error: 'Payment proof payload required.',
        });
      }

      const target = db.orders.find((o) => o.orderNumber === orderNumber);
      if (!target) {
        return res.status(404).json({ ok: false, error: 'Order not found.' });
      }

      if (req.session.role === 'customer') {
        const cust = db.customers.find((c) => c.id === req.session?.userId);
        if (
          !cust ||
          !isOrderOwnedByCustomer(target, toPublicCustomer(cust))
        ) {
          return res.status(403).json({
            ok: false,
            error: 'You can only attach proof to your own orders.',
          });
        }
      }

      const updated: OrderReceipt = { ...target, paymentProof };
      db.orders = db.orders.map((o) =>
        o.orderNumber === orderNumber ? updated : o
      );

      const notif = createNotification(
        'proof_uploaded',
        `MoMo proof uploaded for #${orderNumber}`,
        `${updated.customer.fullName} submitted payment receipt for admin review.`,
        {
          audience: 'admin',
          orderNumber,
        }
      );
      db.notifications.unshift(notif);
      saveDatabase(db);

      broadcastOrderUpdate('order:updated', updated);
      broadcastNotification(notif);
      return res.json({ ok: true, data: updated });
    }
  );

  app.post(
    '/api/orders/claim',
    requireCustomer,
    (req: AuthenticatedRequest, res) => {
      const orderNumber = String((req.body || {}).orderNumber || '')
        .trim()
        .toUpperCase()
        .replace(/^#/, '');
      const cust = db.customers.find((c) => c.id === req.session?.userId);
      if (!cust || !orderNumber) {
        return res.status(400).json({
          ok: false,
          error: 'Order number required.',
        });
      }
      const target = db.orders.find(
        (o) => o.orderNumber.toUpperCase() === orderNumber
      );
      if (!target) {
        return res.status(404).json({
          ok: false,
          error: `Order #${orderNumber} not found.`,
        });
      }
      if (!isOrderOwnedByCustomer(target, toPublicCustomer(cust))) {
        return res.status(403).json({
          ok: false,
          error:
            'This order belongs to a different phone/email contact. Use Verify Receipt for public authenticity lookup.',
        });
      }
      return res.json({ ok: true, data: target });
    }
  );

  app.patch(
    '/api/admin/orders/:orderNumber/status',
    requireAdmin,
    (req, res) => {
      const orderNumber = String(req.params.orderNumber || '').trim();
      const status = String((req.body || {}).status || '').trim() as OrderStatus;
      if (!ALLOWED_ORDER_STATUSES.includes(status)) {
        return res.status(400).json({
          ok: false,
          error: 'Invalid order status value.',
        });
      }

      const existing = db.orders.find((o) => o.orderNumber === orderNumber);
      if (!existing) {
        return res.status(404).json({ ok: false, error: 'Order not found.' });
      }

      const verified =
        status === 'payment_verified' ||
        status === 'dispatched' ||
        status === 'delivered';
      const nowStamp = nowDateTimeLabel();

      const updated: OrderReceipt = {
        ...existing,
        status,
        paymentStatus: verified ? 'verified' : existing.paymentStatus,
        verifiedAt:
          verified && !existing.verifiedAt ? nowStamp : existing.verifiedAt,
        verifiedBy: verified ? "aBOKI' Admin Desk" : existing.verifiedBy,
        certificateAssignedAt:
          verified && !existing.certificateAssignedAt
            ? nowStamp
            : existing.certificateAssignedAt,
        certificateAssignedBy:
          verified && !existing.certificateAssignedBy
            ? "aBOKI' Admin Desk"
            : existing.certificateAssignedBy,
      };

      db.orders = db.orders.map((o) =>
        o.orderNumber === orderNumber ? updated : o
      );

      const custNotif = createNotification(
        'status_update',
        `Order #${orderNumber} updated: ${status.replace('_', ' ')}`,
        verified
          ? 'Your order status is confirmed and your QR verification PDF is accessible in your dashboard.'
          : `Your order status changed to ${status.replace('_', ' ')}.`,
        {
          audience: 'customer',
          targetAccountId: updated.accountId,
          targetContact: updated.customer.email || updated.customer.phone,
          orderNumber,
        }
      );
      db.notifications.unshift(custNotif);
      saveDatabase(db);

      broadcastOrderUpdate('order:updated', updated);
      broadcastNotification(custNotif);
      return res.json({ ok: true, data: updated });
    }
  );

  app.post(
    '/api/admin/orders/:orderNumber/verify',
    requireAdmin,
    (req, res) => {
      const orderNumber = String(req.params.orderNumber || '').trim();
      const existing = db.orders.find((o) => o.orderNumber === orderNumber);
      if (!existing) {
        return res.status(404).json({ ok: false, error: 'Order not found.' });
      }

      const nowStamp = nowDateTimeLabel();
      const updated: OrderReceipt = {
        ...existing,
        paymentStatus: 'verified',
        status:
          existing.status === 'pending_verification'
            ? 'payment_verified'
            : existing.status,
        verifiedAt: existing.verifiedAt || nowStamp,
        verifiedBy: "aBOKI' Admin Desk",
        certificateAssignedAt: nowStamp,
        certificateAssignedBy: "aBOKI' Admin Desk",
      };

      db.orders = db.orders.map((o) =>
        o.orderNumber === orderNumber ? updated : o
      );

      const adminNotif = createNotification(
        'payment',
        `Payment verified & PDF assigned (#${orderNumber})`,
        `Official QR PDF certificate assigned to ${updated.customer.fullName}.`,
        { audience: 'admin', orderNumber }
      );
      const custNotif = createNotification(
        'certificate_assigned',
        `Official QR PDF Assigned (#${orderNumber})`,
        'Your payment is verified! View and download your signed QR PDF certificate in your dashboard.',
        {
          audience: 'customer',
          targetAccountId: updated.accountId,
          targetContact: updated.customer.email || updated.customer.phone,
          orderNumber,
        }
      );
      db.notifications.unshift(custNotif, adminNotif);
      saveDatabase(db);

      broadcastOrderUpdate('order:updated', updated);
      broadcastNotification(adminNotif);
      broadcastNotification(custNotif);
      return res.json({ ok: true, data: updated });
    }
  );

  app.post(
    '/api/admin/orders/:orderNumber/whatsapp',
    requireAdmin,
    (req, res) => {
      const orderNumber = String(req.params.orderNumber || '').trim();
      const existing = db.orders.find((o) => o.orderNumber === orderNumber);
      if (!existing) {
        return res.status(404).json({ ok: false, error: 'Order not found.' });
      }
      const updated: OrderReceipt = { ...existing, whatsappSentAt: nowTimeLabel() };
      db.orders = db.orders.map((o) =>
        o.orderNumber === orderNumber ? updated : o
      );
      saveDatabase(db);
      broadcastOrderUpdate('order:updated', updated);
      return res.json({ ok: true, data: updated });
    }
  );

  app.delete('/api/admin/orders/:orderNumber', requireAdmin, (req, res) => {
    const orderNumber = String(req.params.orderNumber || '').trim();
    const before = db.orders.length;
    db.orders = db.orders.filter((o) => o.orderNumber !== orderNumber);
    if (db.orders.length === before) {
      return res.status(404).json({ ok: false, error: 'Order not found.' });
    }
    saveDatabase(db);
    broadcastToAdmins({ type: 'order:deleted', payload: { orderNumber } });
    return res.json({ ok: true });
  });

  // ========================
  // CHATS & NOTIFICATIONS ROUTES
  // ========================
  app.get('/api/chats', (req: AuthenticatedRequest, res) => {
    if (req.session?.role === 'admin') {
      return res.json({ ok: true, data: db.chatMessages });
    }
    const cust =
      req.session?.role === 'customer'
        ? db.customers.find((c) => c.id === req.session?.userId) || null
        : null;
    const guestThreadId =
      typeof req.query.guestThreadId === 'string'
        ? req.query.guestThreadId.trim()
        : undefined;
    const scoped = getCustomerScopedChats(
      db,
      cust ? toPublicCustomer(cust) : null,
      guestThreadId
    );
    return res.json({ ok: true, data: scoped });
  });

  app.post('/api/chats', (req: AuthenticatedRequest, res) => {
    const body = (req.body || {}) as {
      id?: string;
      threadId?: string;
      sender?: 'customer' | 'admin';
      senderName?: string;
      customerPhone?: string;
      customerContact?: string;
      text?: string;
    };

    const text = String(body.text || '').trim();
    if (!text) {
      return res
        .status(400)
        .json({ ok: false, error: 'Message text cannot be empty.' });
    }

    const requestedSender = body.sender === 'admin' ? 'admin' : 'customer';
    if (requestedSender === 'admin' && req.session?.role !== 'admin') {
      return res.status(401).json({
        ok: false,
        error: 'Admin sign-in required to send admin replies.',
      });
    }

    const verifiedCustomer =
      req.session?.role === 'customer'
        ? db.customers.find((c) => c.id === req.session?.userId) || null
        : null;

    const verifiedAdmin =
      req.session?.role === 'admin'
        ? db.admins.find((a) => a.id === req.session?.userId) || null
        : null;

    const threadId =
      requestedSender === 'admin'
        ? String(body.threadId || 'thread-general').trim()
        : verifiedCustomer?.id ||
          String(body.threadId || 'thread-general').trim();

    const chatEntry: ChatMessage = {
      id:
        typeof body.id === 'string' && body.id
          ? body.id
          : `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      threadId,
      sender: requestedSender,
      senderName:
        requestedSender === 'admin'
          ? verifiedAdmin?.fullName || "aBOKI' Admin Desk"
          : verifiedCustomer?.fullName ||
            String(body.senderName || 'Guest Client').trim(),
      customerPhone:
        verifiedCustomer?.phone ||
        (body.customerPhone ? String(body.customerPhone) : undefined),
      customerContact:
        verifiedCustomer?.contact ||
        (body.customerContact ? String(body.customerContact) : undefined),
      accountId: verifiedCustomer?.id,
      text,
      createdAt: nowTimeLabel(),
    };

    if (!db.chatMessages.some((m) => m.id === chatEntry.id)) {
      db.chatMessages.push(chatEntry);

      if (chatEntry.sender === 'customer') {
        const notif = createNotification(
          'chat',
          `New DM from ${chatEntry.senderName}`,
          chatEntry.text.slice(0, 96),
          { audience: 'admin', threadId: chatEntry.threadId }
        );
        db.notifications.unshift(notif);
        saveDatabase(db);
        broadcastChatMessage(chatEntry);
        broadcastNotification(notif);
      } else {
        const threadCust = [...db.chatMessages]
          .reverse()
          .find((m) => m.threadId === threadId && m.sender === 'customer');
        const notif = createNotification(
          'chat',
          `New reply from ${chatEntry.senderName}`,
          chatEntry.text.slice(0, 96),
          {
            audience: 'customer',
            targetThreadId: threadId,
            targetAccountId: threadCust?.accountId,
            targetContact:
              threadCust?.customerContact || threadCust?.customerPhone,
            threadId,
          }
        );
        db.notifications.unshift(notif);
        saveDatabase(db);
        broadcastChatMessage(chatEntry);
        broadcastNotification(notif);
      }
    }

    return res.status(201).json({ ok: true, data: chatEntry });
  });

  app.get('/api/notifications', (req: AuthenticatedRequest, res) => {
    if (req.session?.role === 'admin') {
      return res.json({ ok: true, data: getAdminScopedNotifications(db) });
    }
    const cust =
      req.session?.role === 'customer'
        ? db.customers.find((c) => c.id === req.session?.userId) || null
        : null;
    const guestThreadId =
      typeof req.query.guestThreadId === 'string'
        ? req.query.guestThreadId.trim()
        : undefined;
    return res.json({
      ok: true,
      data: getCustomerScopedNotifications(
        db,
        cust ? toPublicCustomer(cust) : null,
        guestThreadId
      ),
    });
  });

  app.post(
    '/api/notifications/:id/read',
    (req: AuthenticatedRequest, res) => {
      const id = String(req.params.id || '').trim();
      const target = db.notifications.find((n) => n.id === id);
      if (!target) {
        return res.status(404).json({ ok: false, error: 'Alert not found.' });
      }
      if (target.audience !== 'customer' && req.session?.role !== 'admin') {
        return res.status(401).json({ ok: false, error: 'Unauthorized.' });
      }
      db.notifications = db.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      );
      saveDatabase(db);
      return res.json({ ok: true });
    }
  );

  app.post(
    '/api/notifications/read-all',
    (req: AuthenticatedRequest, res) => {
      const body = (req.body || {}) as {
        audience?: 'admin' | 'customer';
        threadId?: string;
      };
      if (body.audience === 'admin') {
        if (req.session?.role !== 'admin') {
          return res.status(401).json({ ok: false, error: 'Unauthorized.' });
        }
        db.notifications = db.notifications.map((n) =>
          !n.audience || n.audience === 'admin' ? { ...n, read: true } : n
        );
      } else {
        const cust =
          req.session?.role === 'customer'
            ? db.customers.find((c) => c.id === req.session?.userId) || null
            : null;
        const allowedIds = new Set(
          getCustomerScopedNotifications(
            db,
            cust ? toPublicCustomer(cust) : null,
            body.threadId
          ).map((n) => n.id)
        );
        db.notifications = db.notifications.map((n) =>
          allowedIds.has(n.id) ? { ...n, read: true } : n
        );
      }
      saveDatabase(db);
      return res.json({ ok: true });
    }
  );

  // ========================
  // PAYMENT PROOF UPLOAD & PERSISTED SERVING
  // ========================
  app.post('/api/upload-proof', async (req: AuthenticatedRequest, res) => {
    try {
      const body = req.body as {
        dataUrl?: string;
        fileName?: string;
        orderNumber?: string;
        momoReference?: string;
      };
      const rawDataUrl = typeof body?.dataUrl === 'string' ? body.dataUrl : '';
      const match = rawDataUrl.match(
        /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\r\n]+)$/i
      );
      if (!match) {
        return res.status(400).json({
          error: 'Only PNG, JPG, or WEBP proof screenshots are allowed.',
        });
      }

      const rawExt = match[1].toLowerCase();
      const mime = rawExt === 'jpg' ? 'image/jpeg' : `image/${rawExt}`;
      const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
      const base64Payload = match[2].replace(/\s+/g, '');
      const buffer = Buffer.from(base64Payload, 'base64');

      if (buffer.length === 0 || buffer.length > MAX_PROOF_BYTES) {
        return res.status(413).json({
          error: 'Payment proof image must be between 1 byte and 5 MB.',
        });
      }

      const safeFileName = (
        typeof body?.fileName === 'string' && body.fileName
          ? body.fileName
          : `momo-proof.${ext}`
      )
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .slice(0, 80);

      const momoReference =
        typeof body?.momoReference === 'string'
          ? body.momoReference.trim().slice(0, 64)
          : undefined;
      const orderNumber =
        typeof body?.orderNumber === 'string'
          ? body.orderNumber.trim().slice(0, 32)
          : '';

      const uploadedAt = nowDateTimeLabel();

      if (hasCloudinaryConfig()) {
        try {
          const uploaded = await uploadToCloudinary({
            buffer,
            mime,
            fileName: safeFileName,
            orderNumber,
          });
          return res.json({
            url: uploaded.secureUrl,
            publicId: uploaded.publicId,
            fileName: safeFileName,
            uploadedAt,
            momoReference,
            storage: 'cloudinary',
          });
        } catch (err) {
          console.error('Cloudinary upload error:', err);
          return res.status(502).json({
            error:
              'Cloudinary upload failed. Check CLOUDINARY_* credentials in Secrets.',
          });
        }
      }

      if (process.env.NODE_ENV === 'production') {
        return res.status(503).json({
          error: 'Payment proof storage is not configured. Set CLOUDINARY_* values.',
        });
      }

      if (!fs.existsSync(PROOFS_DIR)) {
        fs.mkdirSync(PROOFS_DIR, { recursive: true });
      }
      const proofId = `proof-${crypto.randomUUID()}.${ext}`;
      const diskPath = path.resolve(PROOFS_DIR, proofId);
      if (!diskPath.startsWith(PROOFS_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid proof path.' });
      }
      fs.writeFileSync(diskPath, buffer);

      return res.json({
        url: `/api/proofs/${proofId}`,
        publicId: proofId,
        fileName: safeFileName,
        uploadedAt,
        momoReference,
        storage: 'local-preview',
      });
    } catch {
      return res.status(400).json({ error: 'Malformed payment proof payload.' });
    }
  });

  app.get('/api/proofs/:id', (req, res) => {
    const id = String(req.params.id || '');
    if (!/^proof-[a-zA-Z0-9-]+\.(png|jpg|webp)$/.test(id)) {
      return res.status(400).send('Invalid proof identifier.');
    }
    const diskPath = path.resolve(PROOFS_DIR, id);
    if (
      !diskPath.startsWith(PROOFS_DIR + path.sep) ||
      !fs.existsSync(diskPath)
    ) {
      return res.status(404).send('Proof receipt not found.');
    }
    const ext = path.extname(id).slice(1);
    const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
    res.setHeader('Content-Type', mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=604800');
    return res.sendFile(diskPath);
  });

  // Ensure any unknown /api/* request returns JSON 404 instead of SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found.' });
  });

  // Favicon fallback so /favicon.ico always resolves cleanly (200 OK)
  app.get('/favicon.ico', (_req, res) => {
    const svgIcon = path.resolve(process.cwd(), 'public', 'favicon.svg');
    const pngIcon = path.resolve(
      process.cwd(),
      'public',
      'assets',
      'aistudio',
      'aBOKIshop_aa414ffa.png'
    );
    res.setHeader('Cache-Control', 'public, max-age=604800');
    if (fs.existsSync(svgIcon)) {
      res.setHeader('Content-Type', 'image/svg+xml');
      return res.sendFile(svgIcon);
    }
    if (fs.existsSync(pngIcon)) {
      res.setHeader('Content-Type', 'image/png');
      return res.sendFile(pngIcon);
    }
    return res.status(204).end();
  });

  // Static cache-control hints & direct image asset serving across dev/prod
  app.use(
    '/assets',
    express.static(path.resolve(process.cwd(), 'public', 'assets'), {
      maxAge: '7d',
    })
  );
  app.use(
    '/src/assets',
    express.static(path.resolve(process.cwd(), 'src', 'assets'), {
      maxAge: '7d',
    })
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  // ========================
  // SCOPED REALTIME WEBSOCKET
  // ========================
  wss.on('connection', (ws) => {
    socketMeta.set(ws, { role: 'guest' });

    // Send public catalog/settings immediately without leaking PII
    sendToSocket(ws, {
      type: 'sync:public',
      payload: {
        products: db.products,
        settings: db.settings,
        adminAuthStatus: {
          adminCount: db.admins.length,
          registrationEnabled: db.settings.adminRegistrationEnabled,
        },
      },
    });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as {
          type: string;
          payload?: Record<string, unknown>;
        };
        const payload = msg.payload || {};

        if (msg.type === 'ws:auth') {
          const adminToken =
            typeof payload.adminToken === 'string' ? payload.adminToken : null;
          const customerToken =
            typeof payload.customerToken === 'string'
              ? payload.customerToken
              : null;
          const guestThreadId =
            typeof payload.guestThreadId === 'string'
              ? payload.guestThreadId.trim()
              : undefined;

          const adminSess = sessions.verify(adminToken);
          if (adminSess && adminSess.role === 'admin') {
            socketMeta.set(ws, {
              role: 'admin',
              userId: adminSess.userId,
              guestThreadId,
            });
            sendToSocket(ws, {
              type: 'sync:init',
              payload: buildAdminSnapshot(),
            });
            return;
          }

          const custSess = sessions.verify(customerToken);
          if (custSess && custSess.role === 'customer') {
            const cust = db.customers.find((c) => c.id === custSess.userId);
            const pub = cust ? toPublicCustomer(cust) : null;
            socketMeta.set(ws, {
              role: 'customer',
              userId: custSess.userId,
              guestThreadId,
            });
            sendToSocket(ws, {
              type: 'sync:init',
              payload: buildCustomerSnapshot(pub, guestThreadId),
            });
            return;
          }

          socketMeta.set(ws, { role: 'guest', guestThreadId });
          sendToSocket(ws, {
            type: 'sync:init',
            payload: buildCustomerSnapshot(null, guestThreadId),
          });
        }
      } catch {
        // Ignore malformed socket frames
      }
    });
  });

  if (options?.listen !== false) {
    server.listen(PORT, '0.0.0.0', () => {
      const runtime = getDatabaseRuntimeInfo();
      console.log(
        `aBOKI' Shop server listening on http://0.0.0.0:${PORT} [db: ${runtime.engine}]`
      );
    });
  }

  return { app, server, wss };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  void createServerApp({ listen: true }).catch((err) => {
    console.error(
      'Server startup failed:',
      err instanceof Error ? err.message : err
    );
    process.exitCode = 1;
  });
}
