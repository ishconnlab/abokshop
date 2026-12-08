import { ArrowLeft, Compass, Ruler } from 'lucide-react';
import { BRAND_LOGO } from '../data/catalog';
import { useTranslation } from '../utils/i18nContext';
import { handleProductImageError } from '../utils/shopLogic';

interface NotFoundPageProps {
  requestedPath?: string;
  onGoHome: () => void;
  onBrowseCollection: () => void;
  onGoSupport: () => void;
}

export function NotFoundPage({
  requestedPath,
  onGoHome,
  onBrowseCollection,
  onGoSupport,
}: NotFoundPageProps) {
  const { t } = useTranslation();

  return (
    <section
      data-testid="not-found-page"
      aria-labelledby="not-found-heading"
      className="bg-white min-h-[72vh] flex items-center justify-center px-4 sm:px-6 py-16 sm:py-24 border-b border-neutral-200"
    >
      <div className="max-w-xl w-full text-center space-y-6">
        <div className="inline-flex items-center justify-center bg-black p-2 mx-auto">
          <img
            src={BRAND_LOGO}
            alt="aBOKI' Shop"
            onError={handleProductImageError}
            className="w-10 h-10 object-contain"
          />
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-neutral-500">
            {t('notFound.code')}
          </p>
          <p
            className="text-7xl sm:text-8xl font-extrabold tracking-tighter text-black leading-none select-none"
            aria-hidden="true"
          >
            404
          </p>
          <h1
            id="not-found-heading"
            className="text-2xl sm:text-4xl font-bold uppercase tracking-[0.06em] text-black pt-2"
          >
            {t('notFound.title')}
          </h1>
        </div>

        <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-md mx-auto">
          {t('notFound.subtitle')}
        </p>

        {requestedPath && (
          <p className="inline-block bg-[#F5F5F5] border border-neutral-200 px-3.5 py-1.5 text-xs font-mono text-neutral-700 max-w-full truncate">
            {requestedPath}
          </p>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onGoHome}
            data-testid="not-found-home-btn"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-black text-white px-7 min-h-[46px] text-xs font-bold uppercase tracking-[0.16em] hover:bg-neutral-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t('notFound.backHome')}</span>
          </button>

          <button
            type="button"
            onClick={onBrowseCollection}
            data-testid="not-found-shop-btn"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-black bg-white text-black px-7 min-h-[46px] text-xs font-bold uppercase tracking-[0.16em] hover:bg-neutral-100 transition-colors"
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>{t('notFound.browseCollection')}</span>
          </button>
        </div>

        <div>
          <button
            type="button"
            onClick={onGoSupport}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-600 underline underline-offset-4 hover:text-black transition-colors"
          >
            <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('notFound.euGuide')}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
