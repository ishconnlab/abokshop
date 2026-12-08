import { ChatMessage, OrderReceipt, Product } from '../types/shop';

export interface AdminMetrics {
  grossRevenue: number;
  verifiedRevenue: number;
  pendingRevenue: number;
  totalOrders: number;
  activeOrdersCount: number;
  verifiedOrdersCount: number;
  pendingOrdersCount: number;
  dispatchedOrDeliveredCount: number;
  averageOrderValue: number;
  catalogCount: number;
  discountedCount: number;
  customerMessageCount: number;
  uniqueCustomersCount: number;
}

export interface CategoryRevenuePoint {
  category: string;
  label: string;
  revenue: number;
  units: number;
  sharePercent: number;
}

export interface CustomerSummary {
  key: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  country: string;
  ordersCount: number;
  verifiedOrdersCount: number;
  totalSpent: number;
  lastOrderNumber: string;
  lastOrderDate: string;
  preferredMethod: string;
}

export interface RevenueSeriesPoint {
  label: string;
  sublabel: string;
  amount: number;
  verified: boolean;
}

export function computeAdminMetrics(
  orders: OrderReceipt[],
  products: Product[],
  chatMessages: ChatMessage[]
): AdminMetrics {
  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const grossRevenue = activeOrders.reduce((sum, o) => sum + o.totals.total, 0);
  const verifiedOrders = activeOrders.filter(
    (o) => o.paymentStatus === 'verified'
  );
  const verifiedRevenue = verifiedOrders.reduce(
    (sum, o) => sum + o.totals.total,
    0
  );
  const pendingOrders = activeOrders.filter(
    (o) => o.paymentStatus !== 'verified'
  );
  const pendingRevenue = pendingOrders.reduce(
    (sum, o) => sum + o.totals.total,
    0
  );
  const dispatchedOrDeliveredCount = activeOrders.filter(
    (o) => o.status === 'dispatched' || o.status === 'delivered'
  ).length;

  const averageOrderValue =
    activeOrders.length > 0
      ? Math.round(grossRevenue / activeOrders.length)
      : 0;

  const discountedCount = products.filter(
    (p) => typeof p.compareAtPrice === 'number' && p.compareAtPrice > p.price
  ).length;

  const customerMessageCount = chatMessages.filter(
    (m) => m.sender === 'customer'
  ).length;

  const uniqueKeys = new Set(
    orders.map(
      (o) =>
        o.customer.phone.replace(/\D/g, '') ||
        o.customer.email.toLowerCase() ||
        o.customer.fullName.toLowerCase()
    )
  );

  return {
    grossRevenue,
    verifiedRevenue,
    pendingRevenue,
    totalOrders: orders.length,
    activeOrdersCount: activeOrders.length,
    verifiedOrdersCount: verifiedOrders.length,
    pendingOrdersCount: pendingOrders.length,
    dispatchedOrDeliveredCount,
    averageOrderValue,
    catalogCount: products.length,
    discountedCount,
    customerMessageCount,
    uniqueCustomersCount: uniqueKeys.size,
  };
}

export function computeCategoryMix(orders: OrderReceipt[]): CategoryRevenuePoint[] {
  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const buckets = new Map<string, { revenue: number; units: number }>();

  for (const order of activeOrders) {
    for (const item of order.items) {
      const cat = item.product.category;
      const existing = buckets.get(cat) || { revenue: 0, units: 0 };
      existing.revenue += item.product.price * item.quantity;
      existing.units += item.quantity;
      buckets.set(cat, existing);
    }
  }

  const totalRevenue = Array.from(buckets.values()).reduce(
    (sum, b) => sum + b.revenue,
    0
  );

  const labelMap: Record<string, string> = {
    sneakers: 'Sneakers',
    boots: 'Chelsea & Boots',
    loafers: 'Loafers',
    accessories: 'Accessories',
  };

  return Array.from(buckets.entries())
    .map(([category, data]) => ({
      category,
      label: labelMap[category] || category,
      revenue: data.revenue,
      units: data.units,
      sharePercent:
        totalRevenue > 0 ? Math.round((data.revenue / totalRevenue) * 100) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function buildRevenueSeries(orders: OrderReceipt[]): RevenueSeriesPoint[] {
  const active = orders.filter((o) => o.status !== 'cancelled').slice(0, 7).reverse();
  return active.map((o) => ({
    label: `#${o.orderNumber.slice(-4)}`,
    sublabel: o.customer.fullName.split(' ')[0] || o.createdAt,
    amount: o.totals.total,
    verified: o.paymentStatus === 'verified',
  }));
}

export function aggregateCustomers(orders: OrderReceipt[]): CustomerSummary[] {
  const map = new Map<string, CustomerSummary>();

  for (const order of orders) {
    const cleanPhone = order.customer.phone.replace(/\D/g, '');
    const key = cleanPhone || order.customer.email.toLowerCase();
    const existing = map.get(key);
    const isVerified = order.paymentStatus === 'verified';
    const spent = order.status !== 'cancelled' ? order.totals.total : 0;

    if (!existing) {
      map.set(key, {
        key,
        name: order.customer.fullName,
        phone: order.customer.phone,
        email: order.customer.email,
        city: order.customer.city,
        country: order.customer.country,
        ordersCount: 1,
        verifiedOrdersCount: isVerified ? 1 : 0,
        totalSpent: spent,
        lastOrderNumber: order.orderNumber,
        lastOrderDate: order.createdAt,
        preferredMethod: order.customer.paymentMethod.toUpperCase(),
      });
    } else {
      existing.ordersCount += 1;
      if (isVerified) existing.verifiedOrdersCount += 1;
      existing.totalSpent += spent;
    }
  }

  return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
}

function escapeCsvCell(value: string | number): string {
  const raw = String(value ?? '');
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function buildOrdersCsv(orders: OrderReceipt[]): string {
  const headers = [
    'Order Number',
    'Verification Code',
    'Date',
    'Customer Name',
    'Phone',
    'City',
    'Payment Method',
    'Payment Status',
    'Fulfillment Status',
    'Items',
    'Total (RWF)',
  ];

  const rows = orders.map((o) => [
    o.orderNumber,
    o.verificationCode,
    o.createdAt,
    o.customer.fullName,
    o.customer.phone,
    o.customer.city,
    o.customer.paymentMethod.toUpperCase(),
    o.paymentStatus,
    o.status,
    o.items.map((i) => `${i.product.name} (EU ${i.size} x${i.quantity})`).join('; '),
    o.totals.total,
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\n');
}
