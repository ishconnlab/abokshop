import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../data/catalog';
import {
  DEFAULT_STORE_SETTINGS,
  INITIAL_ADMIN_ORDERS,
} from '../data/adminSeed';
import {
  addToCart,
  buildWhatsAppSendHref,
  calculateCartTotals,
  createVerificationCode,
  filterAndSortProducts,
  formatCurrency,
  formatWhatsAppVerificationMessage,
  isSafeProofImageUrl,
  updateCartQuantity,
  validateCheckoutForm,
} from './shopLogic';
import { CheckoutForm } from '../types/shop';

test('size filter isolates products carrying requested EU sizes', () => {
  const size46 = filterAndSortProducts(PRODUCTS, {
    gender: 'all',
    category: 'all',
    sizes: [46],
    search: '',
    sort: 'featured',
  });
  assert.equal(size46.length, 7);
  assert.ok(size46.every((p) => p.sizes.includes(46)));

  const size36 = filterAndSortProducts(PRODUCTS, {
    gender: 'all',
    category: 'all',
    sizes: [36],
    search: '',
    sort: 'featured',
  });
  assert.equal(size36.length, 6);
  assert.ok(size36.every((p) => p.sizes.includes(36)));
});

test('gender and category filters combine with unisex items included', () => {
  const womenSneakers = filterAndSortProducts(PRODUCTS, {
    gender: 'women',
    category: 'sneakers',
    sizes: [],
    search: '',
    sort: 'featured',
  });
  assert.equal(womenSneakers.length, 3);
  assert.ok(womenSneakers.some((p) => p.id === 'ray-venti-grey'));

  const menBoots = filterAndSortProducts(PRODUCTS, {
    gender: 'men',
    category: 'boots',
    sizes: [],
    search: '',
    sort: 'featured',
  });
  assert.equal(menBoots.length, 2);
  assert.ok(menBoots.some((p) => p.id === 'logan-chad-black'));
});

test('price sorting orders ascending and descending accurately', () => {
  const asc = filterAndSortProducts(PRODUCTS, {
    gender: 'all',
    category: 'all',
    sizes: [],
    search: '',
    sort: 'price-asc',
  });
  assert.equal(asc[0].price, 37500);
  assert.equal(asc[asc.length - 1].price, 525000);

  const desc = filterAndSortProducts(PRODUCTS, {
    gender: 'all',
    category: 'all',
    sizes: [],
    search: '',
    sort: 'price-desc',
  });
  assert.equal(desc[0].price, 525000);
  assert.equal(desc[desc.length - 1].price, 37500);
});

test('cart merges identical product+size items and calculates RWF free shipping + promo', () => {
  const jaseMorris = PRODUCTS[0]; // RWF 231,000
  assert.equal(formatCurrency(jaseMorris.price), 'RWF 231,000');

  let cart = addToCart([], jaseMorris, 42, 1);
  cart = addToCart(cart, jaseMorris, 42, 1);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].quantity, 2);

  // Single item (RWF 231,000) triggers RWF 15,000 shipping
  const singleCart = addToCart([], jaseMorris, 42, 1);
  const singleTotals = calculateCartTotals(singleCart, '');
  assert.equal(singleTotals.subtotal, 231000);
  assert.equal(singleTotals.shipping, 15000);
  assert.equal(singleTotals.freeShippingRemaining, 144000);
  assert.equal(singleTotals.total, 246000);

  // Two items (RWF 462,000) with ABOKI10 applies 10% (RWF 46,200) and free shipping
  const promoTotals = calculateCartTotals(cart, 'aboki10');
  assert.equal(promoTotals.promoApplied, true);
  assert.equal(promoTotals.discount, 46200);
  assert.equal(promoTotals.shipping, 0);
  assert.equal(promoTotals.total, 415800);

  // Decreasing to 0 removes line item
  const cleared = updateCartQuantity(cart, jaseMorris.id, 42, 0);
  assert.equal(cleared.length, 0);
});

test('checkout validation enforces MoMo-only active gateway and accepts valid data', () => {
  const invalid: CheckoutForm = {
    fullName: '',
    email: 'not-an-email',
    phone: '123',
    address: '',
    city: '',
    country: '',
    postalCode: '',
    paymentMethod: 'momo',
    momoNumber: '',
    cardLastFour: '',
    notes: '',
  };

  const invalidRes = validateCheckoutForm(invalid);
  assert.equal(invalidRes.isValid, false);
  assert.ok(invalidRes.errors.fullName);
  assert.ok(invalidRes.errors.email);
  assert.ok(invalidRes.errors.momoNumber);

  const cardAttempt: CheckoutForm = {
    fullName: 'Igis Odogwu',
    email: 'igis@abokishop.com',
    phone: '+250 794701058',
    address: 'KN 14 Ave, Plot 8',
    city: 'Kigali',
    country: 'Rwanda',
    postalCode: '25000',
    paymentMethod: 'card',
    momoNumber: '+250 794701058',
    cardLastFour: '4242',
    notes: '',
  };
  const cardRes = validateCheckoutForm(cardAttempt);
  assert.equal(cardRes.isValid, false);
  assert.ok(cardRes.errors.paymentMethod);

  const valid: CheckoutForm = {
    fullName: 'Igis Odogwu',
    email: 'igis@abokishop.com',
    phone: '+250 794701058',
    address: 'KN 14 Ave, Plot 8',
    city: 'Kigali',
    country: 'Rwanda',
    postalCode: '25000',
    paymentMethod: 'momo',
    momoNumber: '+250 794701058',
    cardLastFour: '',
    notes: 'Call on arrival',
  };

  const validRes = validateCheckoutForm(valid);
  assert.equal(validRes.isValid, true);
  assert.deepEqual(validRes.errors, {});
});

test('search matches EU numeric size, SKU, proof URL validator blocks XSS payloads', () => {
  const eu46 = filterAndSortProducts(PRODUCTS, {
    gender: 'all',
    category: 'all',
    sizes: [],
    search: 'EU 46',
    sort: 'featured',
  });
  assert.equal(eu46.length, 7);

  const skuMatch = filterAndSortProducts(PRODUCTS, {
    gender: 'all',
    category: 'all',
    sizes: [],
    search: '21074400-10L',
    sort: 'featured',
  });
  assert.equal(skuMatch.length, 1);
  assert.equal(skuMatch[0].id, 'jones-gatsby-black');

  const code = createVerificationCode('ABK-2026-8412');
  assert.ok(code.startsWith('ABK-VER-'));

  const msg = formatWhatsAppVerificationMessage(
    INITIAL_ADMIN_ORDERS[0],
    DEFAULT_STORE_SETTINGS
  );
  assert.ok(msg.includes('#ABK-2026-8412'));
  assert.ok(msg.includes('PAYMENT VERIFIED'));

  const waHref = buildWhatsAppSendHref('+250 788412903', msg);
  assert.ok(waHref.startsWith('https://wa.me/250788412903?text='));

  assert.equal(
    isSafeProofImageUrl('https://res.cloudinary.com/demo/image/upload/v1/proof.png'),
    true
  );
  assert.equal(isSafeProofImageUrl('/api/proofs/proof-123.png'), true);
  assert.equal(isSafeProofImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeProofImageUrl('data:text/html,<script>alert(1)</script>'), false);
});

