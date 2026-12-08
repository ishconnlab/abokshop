import { Phone } from 'lucide-react';
import { useState } from 'react';
import { STORE_CONTACT } from '../data/catalog';
import { SupportTab } from '../types/shop';
import { SocialIcons } from './SocialIcons';

interface SupportSizePageProps {
  onFilterBySize: (size: number) => void;
  onBrowseAll: () => void;
}

const SIZE_CHART = [
  { eu: 36, usWomen: '6.0', usMen: '4.5', uk: '3.5', cm: '23.0' },
  { eu: 37, usWomen: '6.5', usMen: '5.0', uk: '4.0', cm: '23.6' },
  { eu: 38, usWomen: '7.5', usMen: '6.0', uk: '5.0', cm: '24.3' },
  { eu: 39, usWomen: '8.5', usMen: '7.0', uk: '6.0', cm: '25.0' },
  { eu: 40, usWomen: '9.5', usMen: '7.5', uk: '6.5', cm: '25.6' },
  { eu: 41, usWomen: '10.0', usMen: '8.0', uk: '7.5', cm: '26.3' },
  { eu: 42, usWomen: '11.0', usMen: '9.0', uk: '8.0', cm: '27.0' },
  { eu: 43, usWomen: '11.5', usMen: '10.0', uk: '9.0', cm: '27.6' },
  { eu: 44, usWomen: '12.5', usMen: '11.0', uk: '10.0', cm: '28.3' },
  { eu: 45, usWomen: '13.5', usMen: '12.0', uk: '11.0', cm: '29.0' },
  { eu: 46, usWomen: '14.5', usMen: '13.0', uk: '12.0', cm: '29.6' },
];

export function SupportSizePage({
  onFilterBySize,
  onBrowseAll,
}: SupportSizePageProps) {
  const [activeTab, setActiveTab] = useState<SupportTab>('sizing');

  return (
    <section
      aria-labelledby="support-heading"
      className="pt-8 pb-24 sm:py-16 bg-white min-h-[70vh]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        {/* Header */}
        <div className="border-b border-neutral-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-500">
              Client Service &amp; Precision Fit
            </p>
            <h1
              id="support-heading"
              className="text-3xl sm:text-4xl font-bold tracking-tight text-black mt-1"
            >
              EU 36–46 Size Guide &amp; Concierge
            </h1>
          </div>

          <button
            type="button"
            onClick={onBrowseAll}
            className="self-start md:self-auto rounded-full bg-black text-white px-6 py-2.5 min-h-[42px] text-xs font-bold uppercase tracking-[0.14em] hover:bg-neutral-800 transition-colors"
          >
            Shop Monochrome Edit
          </button>
        </div>

        {/* Nubikk-style Pill Tabs */}
        <div className="flex flex-wrap gap-2.5" role="tablist" aria-label="Support topics">
          {(
            [
              { id: 'sizing', label: 'EU 36–46 Size Chart' },
              { id: 'craft', label: 'Lightness & Craft' },
              { id: 'delivery', label: 'Delivery & Payments' },
              { id: 'contact', label: 'Direct Contact' },
            ] as { id: SupportTab; label: string }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-5 py-2.5 min-h-[42px] rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${
                  active
                    ? 'bg-black text-white'
                    : 'bg-[#F5F5F5] text-black hover:bg-neutral-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'sizing' && (
          <div className="border border-neutral-200 bg-white p-5 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-neutral-200">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-black">
                  EU 36–46 Conversion Table
                </h2>
                <p className="text-sm text-neutral-600 mt-1">
                  Tap any EU size button on the right to jump straight to matching in-stock footwear.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-black text-xs font-bold uppercase tracking-wider text-neutral-500">
                    <th className="py-3 pr-4">EU Size</th>
                    <th className="py-3 px-3">US Women</th>
                    <th className="py-3 px-3">US Men</th>
                    <th className="py-3 px-3">UK</th>
                    <th className="py-3 px-3">Foot (cm)</th>
                    <th className="py-3 pl-3 text-right">Shop Size</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {SIZE_CHART.map((row) => (
                    <tr key={row.eu} className="hover:bg-[#F5F5F5] transition-colors">
                      <td className="py-3 pr-4 font-bold text-black">EU {row.eu}</td>
                      <td className="py-3 px-3 text-neutral-700">{row.usWomen}</td>
                      <td className="py-3 px-3 text-neutral-700">{row.usMen}</td>
                      <td className="py-3 px-3 text-neutral-700">{row.uk}</td>
                      <td className="py-3 px-3 text-neutral-700">{row.cm} cm</td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => onFilterBySize(row.eu)}
                          className="text-xs font-bold uppercase tracking-wider text-black underline underline-offset-4 hover:text-neutral-600 px-2 py-1"
                        >
                          Shop EU {row.eu}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'craft' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-black text-white p-7 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-neutral-400">
                01. Uppers
              </p>
              <h2 className="text-xl font-bold">Full-Grain Calfskin</h2>
              <p className="text-sm text-neutral-300 leading-relaxed">
                Tumbled Portuguese nappa and waxed box calfskin selected for natural breathability and crisp monochrome structure.
              </p>
            </div>
            <div className="bg-[#F5F5F5] text-black p-7 space-y-3 border border-neutral-200">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-neutral-500">
                02. Outsoles
              </p>
              <h2 className="text-xl font-bold">Extralight Engineered</h2>
              <p className="text-sm text-neutral-700 leading-relaxed">
                Blown EVA and TR lugged soles reduce weight by 40% compared to solid rubber without sacrificing durability.
              </p>
            </div>
            <div className="bg-[#F5F5F5] text-black p-7 space-y-3 border border-neutral-200">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-neutral-500">
                03. Footbed
              </p>
              <h2 className="text-xl font-bold">Anatomical Comfort</h2>
              <p className="text-sm text-neutral-700 leading-relaxed">
                Removable leather-lined memory-foam insoles bridge dress footwear aesthetics with sneaker cushioning.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'delivery' && (
          <div className="border border-neutral-200 p-6 sm:p-8 space-y-4 text-sm text-neutral-700 leading-relaxed">
            <h2 className="text-xl font-bold text-black">
              Shipping, Express Dispatch &amp; Payment Options
            </h2>
            <p>
              Orders over <strong>RWF 375,000</strong> qualify automatically for complimentary express delivery (RWF 15,000 flat courier rate below RWF 375,000). Use privilege code <strong>ABOKI10</strong> in your bag for 10% savings.
            </p>
            <p>
              Accepted checkout methods include <strong>Mobile Money (MTN MoMo / Airtel)</strong>, <strong>Visa &amp; Mastercard</strong>, and <strong>Cash on Delivery</strong> with fit inspection.
            </p>
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-black text-white p-7 space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-neutral-400">
                Direct Client Line
              </p>
              <a
                href={STORE_CONTACT.phoneHref}
                className="inline-flex items-center gap-3 text-2xl font-bold text-white hover:underline tabular-nums whitespace-nowrap"
              >
                <Phone className="w-6 h-6" aria-hidden="true" />
                <span>{STORE_CONTACT.phone}</span>
              </a>
              <p className="text-sm text-neutral-300">
                Call or WhatsApp directly for EU sizing consultation, same-day Kigali delivery, or order assistance.
              </p>
            </div>

            <div className="border border-neutral-200 bg-[#F5F5F5] p-7 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-neutral-500">
                  Social Channels
                </p>
                <p className="text-sm text-neutral-600">
                  Follow new monochrome drops and atelier lookbooks via our official channels.
                </p>
              </div>
              <SocialIcons variant="circle-dark" />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
