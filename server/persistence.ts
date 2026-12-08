import fs from 'fs';
import mongoose from 'mongoose';
import path from 'path';
import {
  DEFAULT_STORE_SETTINGS,
  INITIAL_ADMIN_ORDERS,
  INITIAL_CHAT_MESSAGES,
} from '../src/data/adminSeed';
import { PRODUCTS as DEFAULT_PRODUCTS } from '../src/data/catalog';
import {
  AdminAccount,
  AdminNotification,
  ChatMessage,
  CustomerAccount,
  OrderReceipt,
  Product,
  StoreSettings,
} from '../src/types/shop';
import {
  AdminModel,
  ChatMessageModel,
  CustomerModel,
  NotificationModel,
  OrderModel,
  ProductModel,
  REGISTERED_MODEL_NAMES,
  StoreSettingsModel,
  stripMongoInternalFields,
} from './models';

export interface StoredAdminRecord extends AdminAccount {
  passwordHash: string;
}

export interface StoredCustomerRecord extends CustomerAccount {
  passwordHash: string;
}

export interface PersistedDatabase {
  admins: StoredAdminRecord[];
  customers: StoredCustomerRecord[];
  orders: OrderReceipt[];
  chatMessages: ChatMessage[];
  notifications: AdminNotification[];
  products: Product[];
  settings: StoreSettings;
}

export interface DatabaseRuntimeInfo {
  engine: 'mongodb' | 'local-store';
  mongoConnected: boolean;
  models: readonly string[];
}

const DATA_DIR = path.resolve(process.cwd(), '.aboki-data');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');

let mongoConnected = false;
let mongoSyncQueue: Promise<void> = Promise.resolve();

function assertConfinedPath(targetPath: string): void {
  if (!targetPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path boundary.');
  }
}

export function getDatabaseRuntimeInfo(): DatabaseRuntimeInfo {
  return {
    engine: mongoConnected ? 'mongodb' : 'local-store',
    mongoConnected,
    models: REGISTERED_MODEL_NAMES,
  };
}

export function createDefaultDatabase(): PersistedDatabase {
  return {
    admins: [],
    customers: [],
    orders: structuredClone(INITIAL_ADMIN_ORDERS),
    chatMessages: structuredClone(INITIAL_CHAT_MESSAGES),
    notifications: [],
    products: structuredClone(DEFAULT_PRODUCTS),
    settings: {
      ...DEFAULT_STORE_SETTINGS,
      websiteUrl:
        process.env.PUBLIC_STORE_URL?.trim() || 'https://abokshop.vercel.app',
      adminRegistrationEnabled: true,
    },
  };
}

export function loadDatabase(): PersistedDatabase {
  try {
    assertConfinedPath(STORE_FILE);
    if (!fs.existsSync(STORE_FILE)) {
      const initial = createDefaultDatabase();
      saveLocalSnapshot(initial);
      return initial;
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedDatabase>;
    const defaults = createDefaultDatabase();
    return {
      admins: Array.isArray(parsed.admins) ? parsed.admins : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : defaults.orders,
      chatMessages: Array.isArray(parsed.chatMessages)
        ? parsed.chatMessages
        : defaults.chatMessages,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : [],
      products:
        Array.isArray(parsed.products) && parsed.products.length > 0
          ? parsed.products
          : defaults.products,
      settings: {
        ...defaults.settings,
        ...(parsed.settings || {}),
        adminRegistrationEnabled:
          typeof parsed.settings?.adminRegistrationEnabled === 'boolean'
            ? parsed.settings.adminRegistrationEnabled
            : true,
      },
    };
  } catch {
    return createDefaultDatabase();
  }
}

function saveLocalSnapshot(db: PersistedDatabase): void {
  try {
    assertConfinedPath(STORE_FILE);
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = path.resolve(DATA_DIR, `store.${process.pid}.tmp.json`);
    assertConfinedPath(tmpFile);
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch {
    // Read-only serverless environments (e.g. Vercel without /tmp write) skip local disk
  }
}

async function syncCollectionByKey<T extends Record<string, unknown>>(
  model: mongoose.Model<T>,
  items: T[],
  keyField: keyof T & string
): Promise<void> {
  const keys = items.map((item) => String(item[keyField]));
  if (keys.length === 0) {
    await model.deleteMany({});
    return;
  }
  await model.deleteMany({ [keyField]: { $nin: keys } } as Record<string, unknown>);
  await model.bulkWrite(
    items.map((item) => ({
      updateOne: {
        filter: { [keyField]: item[keyField] } as Record<string, unknown>,
        update: { $set: item },
        upsert: true,
      },
    })),
    { ordered: false }
  );
}

async function persistToMongo(db: PersistedDatabase): Promise<void> {
  if (!mongoConnected) return;
  await Promise.all([
    syncCollectionByKey(AdminModel as unknown as mongoose.Model<Record<string, unknown>>, db.admins as unknown as Record<string, unknown>[], 'id'),
    syncCollectionByKey(CustomerModel as unknown as mongoose.Model<Record<string, unknown>>, db.customers as unknown as Record<string, unknown>[], 'id'),
    syncCollectionByKey(ProductModel as unknown as mongoose.Model<Record<string, unknown>>, db.products as unknown as Record<string, unknown>[], 'id'),
    syncCollectionByKey(OrderModel as unknown as mongoose.Model<Record<string, unknown>>, db.orders as unknown as Record<string, unknown>[], 'orderNumber'),
    syncCollectionByKey(ChatMessageModel as unknown as mongoose.Model<Record<string, unknown>>, db.chatMessages as unknown as Record<string, unknown>[], 'id'),
    syncCollectionByKey(NotificationModel as unknown as mongoose.Model<Record<string, unknown>>, db.notifications as unknown as Record<string, unknown>[], 'id'),
    StoreSettingsModel.updateOne(
      { key: 'singleton' },
      { $set: { key: 'singleton', ...db.settings } },
      { upsert: true }
    ),
  ]);
}

export async function initDatabase(): Promise<PersistedDatabase> {
  const localDb = loadDatabase();
  const mongoUri = process.env.MONGODB_URI?.trim();

  if (!mongoUri) {
    mongoConnected = false;
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI must be configured in production.');
    }
    return localDb;
  }

  try {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
      });
    } else if (mongoose.connection.readyState === 2) {
      await mongoose.connection.asPromise();
    }
    mongoConnected = mongoose.connection.readyState === 1;
    if (!mongoConnected) {
      throw new Error('MongoDB connection did not reach the connected state.');
    }

    const [
      adminDocs,
      customerDocs,
      productDocs,
      orderDocs,
      chatDocs,
      notifDocs,
      settingsDoc,
    ] = await Promise.all([
      AdminModel.find({}).lean(),
      CustomerModel.find({}).lean(),
      ProductModel.find({}).lean(),
      OrderModel.find({}).lean(),
      ChatMessageModel.find({}).lean(),
      NotificationModel.find({}).lean(),
      StoreSettingsModel.findOne({ key: 'singleton' }).lean(),
    ]);

    const hasExistingMongoData =
      productDocs.length > 0 ||
      orderDocs.length > 0 ||
      adminDocs.length > 0 ||
      customerDocs.length > 0 ||
      Boolean(settingsDoc);

    if (!hasExistingMongoData) {
      await persistToMongo(localDb);
      return localDb;
    }

    const hydrated: PersistedDatabase = {
      admins: adminDocs.map((d) =>
        stripMongoInternalFields(d as unknown as Record<string, unknown>)
      ) as unknown as StoredAdminRecord[],
      customers: customerDocs.map((d) =>
        stripMongoInternalFields(d as unknown as Record<string, unknown>)
      ) as unknown as StoredCustomerRecord[],
      products:
        productDocs.length > 0
          ? (productDocs.map((d) =>
              stripMongoInternalFields(d as unknown as Record<string, unknown>)
            ) as unknown as Product[])
          : localDb.products,
      orders: orderDocs.map((d) =>
        stripMongoInternalFields(d as unknown as Record<string, unknown>)
      ) as unknown as OrderReceipt[],
      chatMessages: chatDocs.map((d) =>
        stripMongoInternalFields(d as unknown as Record<string, unknown>)
      ) as unknown as ChatMessage[],
      notifications: notifDocs.map((d) =>
        stripMongoInternalFields(d as unknown as Record<string, unknown>)
      ) as unknown as AdminNotification[],
      settings: settingsDoc
        ? ({
            brandName: settingsDoc.brandName,
            phone: settingsDoc.phone,
            whatsappNumber: settingsDoc.whatsappNumber,
            websiteUrl: settingsDoc.websiteUrl,
            promoCode: settingsDoc.promoCode,
            location: settingsDoc.location,
            adminRegistrationEnabled: settingsDoc.adminRegistrationEnabled,
          } satisfies StoreSettings)
        : localDb.settings,
    };

    saveLocalSnapshot(hydrated);
    return hydrated;
  } catch (err) {
    mongoConnected = false;
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        `MongoDB connection failed: ${err instanceof Error ? err.message : String(err)}`
      );
    }
    console.warn(
      'MongoDB connection unavailable; using local development persistence:',
      err instanceof Error ? err.message : err
    );
    return localDb;
  }
}

export function saveDatabase(db: PersistedDatabase): void {
  saveLocalSnapshot(db);
  if (mongoConnected) {
    const snapshot = structuredClone(db);
    mongoSyncQueue = mongoSyncQueue
      .then(() => persistToMongo(snapshot))
      .catch((err) => {
        console.error('MongoDB background sync error:', err);
      });
  }
}

export function toPublicAdmin(record: StoredAdminRecord): AdminAccount {
  return {
    id: record.id,
    fullName: record.fullName,
    email: record.email,
    createdAt: record.createdAt,
  };
}

export function toPublicCustomer(
  record: StoredCustomerRecord
): CustomerAccount {
  return {
    id: record.id,
    fullName: record.fullName,
    contact: record.contact,
    email: record.email,
    phone: record.phone,
    country: record.country,
    createdAt: record.createdAt,
  };
}
