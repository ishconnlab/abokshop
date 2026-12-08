import { Lock, RotateCcw, ShieldCheck, Unlock } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  AdminAuthStatus,
  OrderReceipt,
  StoreSettings,
} from '../../types/shop';
import { formatCurrency } from '../../utils/shopLogic';

interface AdminSettingsViewProps {
  orders: OrderReceipt[];
  storeSettings: StoreSettings;
  adminAuthStatus: AdminAuthStatus;
  onUpdateSettings: (settings: StoreSettings) => Promise<void> | void;
  onToggleAdminRegistration: (enabled: boolean) => Promise<void> | void;
  onResetDemoData: () => void;
  onOpenCertModal: (orderNumber: string) => void;
  onOpenVerifyRoute: (code: string) => void;
}

export function AdminSettingsView({
  orders,
  storeSettings,
  adminAuthStatus,
  onUpdateSettings,
  onToggleAdminRegistration,
  onResetDemoData,
  onOpenCertModal,
  onOpenVerifyRoute,
}: AdminSettingsViewProps) {
  const [qrLookupCode, setQrLookupCode] = useState('');
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(storeSettings);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [togglingReg, setTogglingReg] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  useEffect(() => {
    setSettingsDraft(storeSettings);
  }, [storeSettings]);

  const matchedQrOrder = qrLookupCode.trim()
    ? orders.find(
        (o) =>
          o.verificationCode.toUpperCase() ===
            qrLookupCode.trim().toUpperCase() ||
          o.orderNumber.toUpperCase() === qrLookupCode.trim().toUpperCase()
      )
    : null;

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError(null);
    setSettingsSavedMsg(false);
    try {
      await onUpdateSettings(settingsDraft);
      setSettingsSavedMsg(true);
      window.setTimeout(() => setSettingsSavedMsg(false), 2400);
    } catch (error) {
      setSettingsError(
        error instanceof Error ? error.message : 'Unable to save store settings.'
      );
    }
  };

  const handleToggleRegistration = async () => {
    setRegError(null);
    setTogglingReg(true);
    try {
      await onToggleAdminRegistration(!storeSettings.adminRegistrationEnabled);
    } catch (err) {
      setRegError(
        err instanceof Error
          ? err.message
          : 'Unable to update admin registration setting.'
      );
    } finally {
      setTogglingReg(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Admin Access & Registration Security Card */}
      <div className="bg-white border border-neutral-200 rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-neutral-100 border border-neutral-200 flex items-center justify-center shrink-0">
            {storeSettings.adminRegistrationEnabled ? (
              <Unlock className="w-5 h-5 text-black" aria-hidden="true" />
            ) : (
              <Lock className="w-5 h-5 text-black" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-black">
              Admin Account Registration Control
            </h2>
            <p className="text-xs text-neutral-600 max-w-xl">
              {storeSettings.adminRegistrationEnabled
                ? 'New administrator sign-ups are currently enabled. Disable public admin registration once your team accounts are created.'
                : 'Admin registration is disabled. Only existing signed-up administrators can log in to the management console.'}
            </p>
            <p className="text-[11px] font-medium text-neutral-600 tabular-nums">
              Registered Administrators: {adminAuthStatus.adminCount} · Status:{' '}
              <span
                data-testid="admin-registration-status-label"
                className="font-semibold text-black"
              >
                {storeSettings.adminRegistrationEnabled
                  ? 'Registration Open'
                  : 'Registration Disabled'}
              </span>
            </p>
            {regError && (
              <p role="alert" className="text-xs font-semibold text-red-700">
                {regError}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={storeSettings.adminRegistrationEnabled}
          aria-label={
            storeSettings.adminRegistrationEnabled
              ? 'Disable Admin Registration'
              : 'Enable Admin Registration'
          }
          data-testid="toggle-admin-registration"
          disabled={togglingReg}
          onClick={handleToggleRegistration}
          className={`shrink-0 min-h-[42px] px-4 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
            storeSettings.adminRegistrationEnabled
              ? 'bg-black text-white border-black hover:bg-neutral-800'
              : 'bg-white text-black border-black hover:bg-neutral-100'
          }`}
        >
          {togglingReg
            ? 'Updating...'
            : storeSettings.adminRegistrationEnabled
              ? 'Disable Admin Registration'
              : 'Enable Admin Registration'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-neutral-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-black shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-black">
                QR &amp; Certificate Authenticity Lookup
              </h2>
              <p className="text-xs text-neutral-600">
                Verify an Order # (ABK-2026-8412) or Certificate ID (ABK-VER-...)
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-qr-lookup-input"
              className="block text-xs font-medium text-neutral-700 mb-1"
            >
              Order # or Certificate ID
            </label>
            <input
              id="admin-qr-lookup-input"
              type="text"
              value={qrLookupCode}
              onChange={(e) => setQrLookupCode(e.target.value)}
              placeholder="Paste Order # or ABK-VER-... code"
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:border-black"
            />
          </div>

          {matchedQrOrder ? (
            <div className="bg-neutral-50 border border-black rounded-xl p-4 space-y-2 text-xs">
              <p className="font-bold text-black">
                Match Confirmed — #{matchedQrOrder.orderNumber}
              </p>
              <p className="text-neutral-700">
                Buyer: <strong>{matchedQrOrder.customer.fullName}</strong> (
                {matchedQrOrder.customer.phone})
              </p>
              <p className="text-neutral-700 tabular-nums">
                Total: <strong>{formatCurrency(matchedQrOrder.totals.total)}</strong> ·{' '}
                {matchedQrOrder.paymentStatus === 'verified'
                  ? 'Payment Verified'
                  : 'Pending Verification'}
              </p>
              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenCertModal(matchedQrOrder.orderNumber)}
                  className="rounded-lg bg-black text-white px-4 py-2 min-h-[38px] text-xs font-semibold hover:bg-neutral-800 transition-colors"
                >
                  Open PDF / WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => onOpenVerifyRoute(matchedQrOrder.verificationCode)}
                  className="rounded-lg border border-black px-4 py-2 min-h-[38px] text-xs font-semibold hover:bg-neutral-100 transition-colors"
                >
                  View Public QR Page
                </button>
              </div>
            </div>
          ) : qrLookupCode.trim().length > 2 ? (
            <p className="text-xs font-medium text-neutral-600">
              No matching certificate found for &ldquo;{qrLookupCode}&rdquo;.
            </p>
          ) : null}
        </div>

        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-neutral-200 rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 className="text-sm font-semibold text-black">
              Storefront &amp; Verification Contact Details
            </h2>
            <p className="text-xs text-neutral-600">
              Updates contact details stamped onto exported QR PDF certificates
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="settings-phone-input"
                className="block text-xs font-medium text-neutral-700 mb-1"
              >
                Concierge &amp; PDF Phone
              </label>
              <input
                id="settings-phone-input"
                type="text"
                value={settingsDraft.phone}
                onChange={(e) =>
                  setSettingsDraft((p) => ({ ...p, phone: e.target.value }))
                }
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-neutral-300 bg-white text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="settings-website-input"
                className="block text-xs font-medium text-neutral-700 mb-1"
              >
                Store Website URL (QR &amp; Footer Stamp)
              </label>
              <input
                id="settings-website-input"
                type="text"
                value={settingsDraft.websiteUrl}
                onChange={(e) =>
                  setSettingsDraft((p) => ({
                    ...p,
                    websiteUrl: e.target.value,
                  }))
                }
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-neutral-300 bg-white text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="settings-promo-input"
                className="block text-xs font-medium text-neutral-700 mb-1"
              >
                Promo Privilege Code
              </label>
              <input
                id="settings-promo-input"
                type="text"
                value={settingsDraft.promoCode}
                onChange={(e) =>
                  setSettingsDraft((p) => ({
                    ...p,
                    promoCode: e.target.value.toUpperCase(),
                  }))
                }
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-neutral-300 bg-white text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              className="w-full sm:w-auto rounded-lg bg-black text-white px-5 py-2.5 min-h-[42px] text-xs font-semibold hover:bg-neutral-800 transition-colors"
            >
              Save Settings
            </button>
            <button
              type="button"
              onClick={onResetDemoData}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] text-xs font-semibold text-neutral-700 hover:text-black underline underline-offset-4"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Default Catalog &amp; Orders</span>
            </button>
          </div>

          {settingsSavedMsg && (
            <p role="status" className="text-xs font-semibold text-emerald-700">
              Store settings saved across Storefront &amp; PDF generator.
            </p>
          )}
          {settingsError && (
            <p role="alert" className="text-xs font-semibold text-red-700">
              {settingsError}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
