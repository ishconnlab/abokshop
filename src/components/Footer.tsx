import { ArrowUp, Check, Globe, Lock, Minus, Phone, Plus } from 'lucide-react';
import { useState } from 'react';
import { BRAND_LOGO, STORE_CONTACT } from '../data/catalog';
import { CategoryFilter, GenderFilter } from '../types/shop';
import { AppLanguage, SUPPORTED_LANGUAGES } from '../utils/i18n';
import { useTranslation } from '../utils/i18nContext';
import { handleProductImageError } from '../utils/shopLogic';
import { SocialIcons } from './SocialIcons';

interface FooterProps {
  onNavigateCollection: (gender: GenderFilter, category?: CategoryFilter) => void;
  onGoSupport: () => void;
  onGoWishlist: () => void;
  onGoAccount: () => void;
  onGoAdmin: () => void;
  onOpenChat: () => void;
}

export function Footer({
  onNavigateCollection,
  onGoSupport,
  onGoWishlist,
  onGoAccount,
  onGoAdmin,
  onOpenChat,
}: FooterProps) {
  const { language, setLanguage, t } = useTranslation();
  const [newsletterOpen, setNewsletterOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [openCol, setOpenCol] = useState<string | null>(null);
  const [currency, setCurrency] = useState<'RWF' | 'USD $'>('RWF');

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim().includes('@')) return;
    setSubscribed(true);
    setEmail('');
  };

  const toggleMobileCol = (key: string) => {
    setOpenCol((prev) => (prev === key ? null : key));
  };

  return (
    <footer
      id="contact"
      className="bg-white text-black border-t border-neutral-200 pb-28 lg:pb-24"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 pt-12 sm:pt-16">
        {/* Top Brand + Concierge Header matching nubikk-footer-desktop.png */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-10 sm:pb-12">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="aBOKI' Shop back to top"
            className="inline-flex items-center gap-4 self-start focus-visible:outline-2 focus-visible:outline-black"
          >
            <img
              src={BRAND_LOGO}
              alt="aBOKI' Shop"
              onError={handleProductImageError}
              className="h-9 w-9 object-contain bg-black p-0.5 shrink-0"
            />
            <span className="text-lg sm:text-2xl font-bold tracking-[0.42em] uppercase text-black">
              aBOKI&apos; SHOP
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-6 text-xs sm:text-sm font-medium text-neutral-700">
            <a
              href={STORE_CONTACT.phoneHref}
              className="inline-flex items-center gap-2 hover:text-black hover:underline underline-offset-4 tabular-nums whitespace-nowrap"
            >
              <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{STORE_CONTACT.phone}</span>
            </a>
            <button
              type="button"
              onClick={onGoSupport}
              className="hover:text-black hover:underline underline-offset-4 whitespace-nowrap"
            >
              {t('footer.conciergeLink')}
            </button>
          </div>
        </div>

        {/* Middle 4 Columns: +/- Accordions on Mobile, 4 Crisp Columns on Desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 lg:gap-10 pb-10 sm:pb-12 border-b border-neutral-200">
          {/* Column 1: Shop Shoes */}
          <div className="lg:col-span-3 border-b border-neutral-100 lg:border-b-0 py-2 lg:py-0">
            <button
              type="button"
              onClick={() => toggleMobileCol('shop')}
              aria-expanded={openCol === 'shop'}
              className="w-full lg:pointer-events-none flex items-center justify-between py-2.5 lg:py-0 lg:mb-5 text-left"
            >
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-black">
                {t('footer.shopShoes')}
              </span>
              <span className="lg:hidden text-neutral-700" aria-hidden="true">
                {openCol === 'shop' ? (
                  <Minus className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
              </span>
            </button>
            <ul
              className={`space-y-2.5 text-sm text-neutral-600 pb-3 lg:pb-0 ${
                openCol === 'shop' ? 'block' : 'hidden lg:block'
              }`}
            >
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateCollection('women', 'all')}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('footer.shoesWomen')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateCollection('men', 'all')}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('footer.shoesMen')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateCollection('all', 'sneakers')}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('nav.sneakers')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateCollection('all', 'boots')}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('nav.bootsAndChelsea')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateCollection('all', 'loafers')}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('collection.loafers')}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 2: About Us */}
          <div className="lg:col-span-3 border-b border-neutral-100 lg:border-b-0 py-2 lg:py-0">
            <button
              type="button"
              onClick={() => toggleMobileCol('about')}
              aria-expanded={openCol === 'about'}
              className="w-full lg:pointer-events-none flex items-center justify-between py-2.5 lg:py-0 lg:mb-5 text-left"
            >
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-black">
                {t('footer.aboutUs')}
              </span>
              <span className="lg:hidden text-neutral-700" aria-hidden="true">
                {openCol === 'about' ? (
                  <Minus className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
              </span>
            </button>
            <ul
              className={`space-y-2.5 text-sm text-neutral-600 pb-3 lg:pb-0 ${
                openCol === 'about' ? 'block' : 'hidden lg:block'
              }`}
            >
              <li>
                <button
                  type="button"
                  onClick={onGoSupport}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('mobile.about')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateCollection('all', 'all')}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('footer.monochromeCapsule')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onGoSupport}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('footer.lightnessStandard')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onGoWishlist}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('footer.savedWishlist')}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Support */}
          <div className="lg:col-span-3 border-b border-neutral-100 lg:border-b-0 py-2 lg:py-0">
            <button
              type="button"
              onClick={() => toggleMobileCol('support')}
              aria-expanded={openCol === 'support'}
              className="w-full lg:pointer-events-none flex items-center justify-between py-2.5 lg:py-0 lg:mb-5 text-left"
            >
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-black">
                {t('footer.support')}
              </span>
              <span className="lg:hidden text-neutral-700" aria-hidden="true">
                {openCol === 'support' ? (
                  <Minus className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
              </span>
            </button>
            <ul
              className={`space-y-2.5 text-sm text-neutral-600 pb-3 lg:pb-0 ${
                openCol === 'support' ? 'block' : 'hidden lg:block'
              }`}
            >
              <li>
                <button
                  type="button"
                  onClick={onGoSupport}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('nav.contact')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onGoSupport}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('nav.euSizeGuideFull')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onGoSupport}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('footer.deliveryPayments')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('mobile.liveChat')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onGoAccount}
                  className="hover:text-black hover:underline underline-offset-4"
                >
                  {t('footer.accountTracking')}
                </button>
              </li>
              <li>
                <a
                  href={STORE_CONTACT.phoneHref}
                  className="hover:text-black hover:underline underline-offset-4 whitespace-nowrap tabular-nums"
                >
                  {STORE_CONTACT.phone}
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Newsletter */}
          <div className="lg:col-span-3 pt-5 lg:pt-0 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-black">
              {t('footer.newsletter')}
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              {t('footer.newsletterDesc')}
            </p>
            {subscribed ? (
              <div className="rounded-full border border-black px-5 py-3 text-xs font-semibold flex items-center gap-2 text-black">
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('footer.subscribedMsg')}</span>
              </div>
            ) : !newsletterOpen ? (
              <button
                type="button"
                onClick={() => setNewsletterOpen(true)}
                className="w-full sm:w-auto rounded-full border border-neutral-400 px-7 py-3 min-h-[46px] text-xs font-medium uppercase tracking-[0.14em] text-neutral-800 hover:border-black hover:bg-black hover:text-white transition-colors"
              >
                {t('footer.newsletterCta')}
              </button>
            ) : (
              <form onSubmit={handleNewsletter} className="flex flex-col gap-2">
                <label htmlFor="newsletter-email" className="sr-only">
                  Email for newsletter
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('footer.newsletterPlaceholder')}
                  className="min-h-[44px] px-4 rounded-full border border-neutral-400 text-sm text-black placeholder:text-neutral-500 focus:outline-none focus:border-black"
                />
                <button
                  type="submit"
                  className="min-h-[44px] rounded-full bg-black text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors"
                >
                  {t('footer.subscribe')}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Utility Bar matching nubikk-footer-desktop.png & nubikk-footer-mobile.png */}
        <div className="pt-8 lg:pr-48 flex flex-col lg:flex-row lg:items-center justify-between gap-6 text-xs text-neutral-600">
          {/* Mobile: Circular Socials First (matching nubikk-footer-mobile.png); Desktop: Right-aligned next to Scroll-to-Top */}
          <div className="lg:order-3 flex items-center justify-between lg:justify-end gap-4">
            <SocialIcons variant="circle-dark" />
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Scroll back to top"
              className="w-10 h-10 rounded-full bg-black text-white inline-flex items-center justify-center hover:bg-neutral-700 transition-colors shrink-0"
            >
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Language / Currency / Lock Portal + Copyright */}
          <div className="lg:order-1 flex flex-wrap items-center gap-3 sm:gap-4">
            <div className="inline-flex items-center rounded-full border border-neutral-300 hover:border-black transition-colors px-3 py-1.5 text-xs font-semibold text-black">
              <Globe className="w-3.5 h-3.5 mr-1.5 shrink-0" aria-hidden="true" />
              <label htmlFor="footer-language-select" className="sr-only">
                {t('footer.languageLabel')}
              </label>
              <select
                id="footer-language-select"
                data-testid="footer-language-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="bg-transparent pr-1 text-xs font-semibold text-black focus:outline-none cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.short} · {lang.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() =>
                setCurrency((prev) => (prev === 'USD $' ? 'RWF' : 'USD $'))
              }
              aria-label="Toggle display currency"
              className="inline-flex items-center rounded-full border border-neutral-300 px-3.5 py-2 text-xs font-semibold text-black hover:border-black transition-colors"
            >
              {currency}
            </button>

            <span className="text-neutral-700 font-medium">
              aBOKI&apos; Shop {new Date().getFullYear()} © {t('footer.rightsReserved')}
            </span>

            <button
              type="button"
              onClick={onGoSupport}
              className="underline underline-offset-4 hover:text-black"
            >
              {t('footer.termsSizing')}
            </button>

            <button
              type="button"
              onClick={onGoAdmin}
              data-testid="footer-lock-btn"
              aria-label={t('footer.privatePortalAria')}
              className="w-8 h-8 rounded-full border border-neutral-300 text-neutral-700 hover:border-black hover:text-black inline-flex items-center justify-center transition-colors"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Monochrome Payment Method Badges */}
          <div className="lg:order-2 flex flex-wrap items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-black">
            <span className="border border-neutral-300 px-2.5 py-1">VISA</span>
            <span className="border border-neutral-300 px-2.5 py-1">MC</span>
            <span className="border border-neutral-300 px-2.5 py-1">MOMO</span>
            <span className="border border-neutral-300 px-2.5 py-1">COD</span>
          </div>
        </div>

        {/* Studio Location & Developer Credit Strip */}
        <div className="mt-6 pt-4 border-t border-neutral-100 lg:pr-48 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] tracking-[0.06em] text-neutral-600">
          <span className="text-neutral-500">{STORE_CONTACT.location}</span>
          <div
            data-testid="footer-dev-credit"
            className="inline-flex flex-wrap items-center gap-1.5 font-medium text-neutral-700"
          >
            <span>{t('footer.devByLabel')}</span>
            <a
              href="https://portfolio.ishconnect.rw/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit Ish's portfolio (portfolio.ishconnect.rw)"
              className="font-bold text-black underline underline-offset-4 hover:text-neutral-600 transition-colors"
            >
              (portfolio.ishconnect.rw)
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
