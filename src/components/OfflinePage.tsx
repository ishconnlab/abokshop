import { RefreshCw, ShoppingBag, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { BRAND_LOGO } from '../data/catalog';
import { apiFetchHealth } from '../services/apiClient';
import { useTranslation } from '../utils/i18nContext';
import { handleProductImageError } from '../utils/shopLogic';

interface OfflinePageProps {
  savedBagCount: number;
  onRestored: () => Promise<void> | void;
  onDismissPreview?: () => void;
}

export function OfflinePage({
  savedBagCount,
  onRestored,
  onDismissPreview,
}: OfflinePageProps) {
  const { t } = useTranslation();
  const [checking, setChecking] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const handleRetry = async () => {
    setChecking(true);
    setStatusError(null);
    try {
      const health = await apiFetchHealth();
      if (!health.ok) throw new Error(t('offline.subtitle'));
      await onRestored();
      onDismissPreview?.();
    } catch (error) {
      setStatusError(
        error instanceof Error ? error.message : t('offline.subtitle')
      );
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      data-testid="offline-page"
      role="alert"
      aria-live="assertive"
      className="min-h-screen bg-black text-white flex flex-col items-center justify-center px-5 py-16 text-center"
    >
      <div className="max-w-md w-full space-y-6">
        <div className="inline-flex items-center justify-center border border-neutral-800 bg-neutral-950 p-2 mx-auto">
          <img
            src={BRAND_LOGO}
            alt="aBOKI' Shop"
            onError={handleProductImageError}
            className="w-11 h-11 object-contain"
          />
        </div>

        <div className="w-16 h-16 rounded-full border border-neutral-700 bg-neutral-900 flex items-center justify-center mx-auto">
          <WifiOff className="w-7 h-7 text-white" aria-hidden="true" />
        </div>

        <div className="space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-neutral-400">
            {t('offline.badge')}
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold uppercase tracking-[0.06em] text-white">
            {t('offline.title')}
          </h1>
          <p className="text-sm text-neutral-300 leading-relaxed">
            {statusError || t('offline.subtitle')}
          </p>
        </div>

        <div className="border border-neutral-800 bg-neutral-950/80 p-4 rounded-2xl space-y-2 text-xs text-neutral-300">
          <div className="flex items-center justify-center gap-2 font-semibold text-white">
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums">({savedBagCount})</span>
          </div>
          <p>{t('offline.savedHint')}</p>
        </div>

        <button
          type="button"
          onClick={handleRetry}
          disabled={checking}
          data-testid="offline-retry-btn"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-white text-black px-8 min-h-[46px] text-xs font-bold uppercase tracking-[0.16em] hover:bg-neutral-200 disabled:opacity-60 transition-colors"
        >
          <RefreshCw
            className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{checking ? t('offline.checking') : t('offline.retry')}</span>
        </button>
      </div>
    </div>
  );
}
