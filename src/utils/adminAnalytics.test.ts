import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_ADMIN_ORDERS,
  INITIAL_CHAT_MESSAGES,
} from '../data/adminSeed';
import { PRODUCTS } from '../data/catalog';
import {
  aggregateCustomers,
  buildOrdersCsv,
  buildRevenueSeries,
  computeAdminMetrics,
  computeCategoryMix,
} from './adminAnalytics';

test('computeAdminMetrics calculates RWF revenue, counts, and AOV accurately', () => {
  const metrics = computeAdminMetrics(
    INITIAL_ADMIN_ORDERS,
    PRODUCTS,
    INITIAL_CHAT_MESSAGES
  );

  assert.equal(metrics.grossRevenue, 1369500);
  assert.equal(metrics.verifiedRevenue, 897000);
  assert.equal(metrics.pendingRevenue, 472500);
  assert.equal(metrics.totalOrders, 3);
  assert.equal(metrics.verifiedOrdersCount, 2);
  assert.equal(metrics.pendingOrdersCount, 1);
  assert.equal(metrics.averageOrderValue, 456500);
  assert.equal(metrics.catalogCount, 13);
  assert.equal(metrics.uniqueCustomersCount, 3);
});

test('computeCategoryMix and buildRevenueSeries group RWF totals accurately', () => {
  const mix = computeCategoryMix(INITIAL_ADMIN_ORDERS);
  assert.ok(mix.length >= 2);
  const sneakers = mix.find((m) => m.category === 'sneakers');
  assert.ok(sneakers);
  assert.equal(sneakers.units, 2);

  const series = buildRevenueSeries(INITIAL_ADMIN_ORDERS);
  assert.equal(series.length, 3);
  assert.equal(series[2].label, '#8412');
  assert.equal(series[2].amount, 606000);
});

test('aggregateCustomers and buildOrdersCsv format client directory and CSV cleanly', () => {
  const customers = aggregateCustomers(INITIAL_ADMIN_ORDERS);
  assert.equal(customers.length, 3);
  assert.equal(customers[0].name, 'Patrick Mugisha');
  assert.equal(customers[0].totalSpent, 606000);

  const csv = buildOrdersCsv(INITIAL_ADMIN_ORDERS);
  const lines = csv.split('\n');
  assert.equal(lines.length, 4);
  assert.ok(lines[0].includes('Total (RWF)'));
  assert.ok(lines[1].includes('ABK-2026-8412'));
  assert.ok(lines[1].includes('606000'));
});
