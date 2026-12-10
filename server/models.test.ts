import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AdminModel,
  CustomerModel,
  ProductModel,
  OrderModel,
  ChatMessageModel,
  NotificationModel,
  StoreSettingsModel,
  REGISTERED_MODEL_NAMES,
  sanitizeNoSqlInput,
} from './models';

test('all 7 Mongoose models are registered and validate valid payloads synchronously', async () => {
  assert.equal(REGISTERED_MODEL_NAMES.length, 7);

  const product = new ProductModel({
    id: 'jase-morris-white',
    sku: '21098000-30X',
    name: 'Jase Morris',
    subtitle: 'White Sneakers for Men',
    category: 'sneakers',
    gender: 'men',
    price: 231000,
    colorway: 'White Leather / Stone Grey',
    material: 'Handcrafted Portuguese Premium Leather',
    sole: 'EVA Sole',
    fitNote: 'True to EU size.',
    description: 'Clean sneaker description.',
    image: '/src/assets/images/shoe_jase_morris_white_1796545250744.jpg',
    gallery: ['/src/assets/images/shoe_jase_morris_white_1796545250744.jpg'],
    sizes: [40, 41, 42],
  });
  assert.equal(product.validateSync(), undefined);

  const invalidProduct = new ProductModel({ name: 'Missing Price', price: -10 });
  assert.ok(invalidProduct.validateSync(), 'negative price should fail schema validation');

  const admin = new AdminModel({
    id: 'adm-1',
    fullName: 'Store Admin',
    email: 'ADMIN@ABOKISHOP.COM',
    passwordHash: 'salt:hash',
    createdAt: 'Dec 7, 2026',
  });
  assert.equal(admin.validateSync(), undefined);
  assert.equal(admin.email, 'admin@abokishop.com');

  const customer = new CustomerModel({
    id: 'acc-1',
    fullName: 'Keza Nadine',
    contact: '+250788123456',
    phone: '+250788123456',
    country: 'Rwanda',
    passwordHash: 'salt:hash',
    createdAt: 'Dec 7, 2026',
  });
  assert.equal(customer.validateSync(), undefined);

  const { PRODUCTS } = await import('../src/data/catalog');
  const { INITIAL_ADMIN_ORDERS } = await import('../src/data/adminSeed');

  for (const prod of PRODUCTS) {
    const doc = new ProductModel(prod);
    assert.equal(doc.validateSync(), undefined, `Catalog product ${prod.id} should pass schema validation`);
  }

  for (const seedOrder of INITIAL_ADMIN_ORDERS) {
    const orderDoc = new OrderModel(seedOrder);
    assert.equal(
      orderDoc.validateSync(),
      undefined,
      `Seed order ${seedOrder.orderNumber} should pass schema validation`
    );
  }

  const chat = new ChatMessageModel({
    id: 'chat-1',
    threadId: 'acc-1',
    sender: 'customer',
    senderName: 'Keza Nadine',
    text: 'Hello',
    createdAt: '10:00 AM',
  });
  assert.equal(chat.validateSync(), undefined);

  const notif = new NotificationModel({
    id: 'notif-1',
    audience: 'admin',
    type: 'order',
    title: 'New Order',
    body: 'Order placed',
    createdAt: '10:01 AM',
    read: false,
  });
  assert.equal(notif.validateSync(), undefined);

  const settings = new StoreSettingsModel({
    brandName: "aBOKI' Shop",
    phone: '+250 794701058',
    whatsappNumber: '+250794701058',
    websiteUrl: 'https://aboki.ishconnect.rw',
    promoCode: 'ABOKI10',
    location: 'Kigali',
    adminRegistrationEnabled: true,
  });
  assert.equal(settings.validateSync(), undefined);
});

test('sanitizeNoSqlInput strips $ operators and dotted keys recursively', () => {
  const dirty = {
    email: { $gt: '' },
    'nested.key': 'evil',
    safe: 'ok',
    list: [{ $ne: null, valid: 42 }],
  };
  const cleaned = sanitizeNoSqlInput(dirty) as Record<string, unknown>;
  assert.deepEqual(cleaned, {
    email: {},
    safe: 'ok',
    list: [{ valid: 42 }],
  });
});
