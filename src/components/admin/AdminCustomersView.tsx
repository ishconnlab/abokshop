import { ExternalLink, Search, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { OrderReceipt } from '../../types/shop';
import { aggregateCustomers } from '../../utils/adminAnalytics';
import { buildWhatsAppSendHref, formatCurrency } from '../../utils/shopLogic';

interface AdminCustomersViewProps {
  orders: OrderReceipt[];
  onInspectCustomerOrders: (customerPhoneOrName: string) => void;
}

export function AdminCustomersView({
  orders,
  onInspectCustomerOrders,
}: AdminCustomersViewProps) {
  const [query, setQuery] = useState('');

  const customers = useMemo(() => aggregateCustomers(orders), [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
    );
  }, [customers, query]);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-neutral-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Users className="w-4 h-4 text-neutral-500 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-black">
              Client Directory ({customers.length})
            </h2>
            <p className="text-xs text-neutral-500">
              Aggregated automatically from verified and pending store orders
            </p>
          </div>
        </div>

        <div className="relative sm:w-72 min-w-0">
          <Search
            className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search customers by name, phone, email, or city"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search client name, phone, city..."
            className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-neutral-300 bg-white text-xs sm:text-sm focus:outline-none focus:border-black"
          />
        </div>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-neutral-500">
            No customers match your search.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/80 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Orders</th>
                    <th className="py-3 px-4 text-right">Total Spend</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-xs">
                  {filtered.map((c) => (
                    <tr
                      key={c.key}
                      className="hover:bg-neutral-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-black">{c.name}</p>
                        <p className="text-[11px] text-neutral-500">
                          Last order #{c.lastOrderNumber} · {c.preferredMethod}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-700">
                        <p className="tabular-nums">{c.phone}</p>
                        <p className="text-[11px] text-neutral-500 truncate max-w-[180px]">
                          {c.email}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-700 whitespace-nowrap">
                        {c.city}, {c.country}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums text-neutral-700 whitespace-nowrap">
                        {c.ordersCount} ({c.verifiedOrdersCount} verified)
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-black tabular-nums whitespace-nowrap">
                        {formatCurrency(c.totalSpent)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onInspectCustomerOrders(c.name)}
                            className="h-8 px-2.5 rounded-lg border border-neutral-300 text-[11px] font-semibold hover:border-black transition-colors"
                          >
                            Orders
                          </button>
                          <a
                            href={buildWhatsAppSendHref(
                              c.phone,
                              `Hello ${c.name}, reaching out from aBOKI' Shop Client Concierge regarding your order #${c.lastOrderNumber}.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 px-2.5 rounded-lg bg-black text-white text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-neutral-800 transition-colors"
                          >
                            <span>WhatsApp</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-neutral-200">
              {filtered.map((c) => (
                <div key={c.key} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-black truncate">
                        {c.name}
                      </p>
                      <p className="text-xs text-neutral-500 tabular-nums">
                        {c.phone} · {c.city}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-black tabular-nums shrink-0">
                      {formatCurrency(c.totalSpent)}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-600 tabular-nums">
                    {c.ordersCount} order(s) · Last #{c.lastOrderNumber} ({c.lastOrderDate})
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onInspectCustomerOrders(c.name)}
                      className="min-h-[38px] rounded-lg border border-neutral-300 text-xs font-semibold"
                    >
                      View Orders
                    </button>
                    <a
                      href={buildWhatsAppSendHref(
                        c.phone,
                        `Hello ${c.name}, reaching out from aBOKI' Shop Concierge regarding order #${c.lastOrderNumber}.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] rounded-lg bg-black text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
                    >
                      <span>WhatsApp</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
