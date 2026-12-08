import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { BRAND_LOGO } from '../../data/catalog';
import {
  AdminAuthPayload,
  fetchAdminAuthStatus,
  loginAdminAccount,
  registerAdminAccount,
} from '../../services/apiClient';
import { AdminAuthStatus } from '../../types/shop';

interface AdminAuthScreenProps {
  initialStatus: AdminAuthStatus;
  onAuthenticated: (payload: AdminAuthPayload) => void;
  onBackHome: () => void;
}

export function AdminAuthScreen({
  initialStatus,
  onAuthenticated,
  onBackHome,
}: AdminAuthScreenProps) {
  const [status, setStatus] = useState<AdminAuthStatus>(initialStatus);
  const [mode, setMode] = useState<'login' | 'register'>(() =>
    initialStatus.registrationEnabled && initialStatus.adminCount === 0
      ? 'register'
      : 'login'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStatus(initialStatus);
    if (!initialStatus.registrationEnabled) {
      setMode('login');
    }
  }, [initialStatus]);

  useEffect(() => {
    let active = true;
    fetchAdminAuthStatus()
      .then((fresh) => {
        if (!active) return;
        setStatus(fresh);
        if (!fresh.registrationEnabled) {
          setMode('login');
        } else if (fresh.adminCount === 0) {
          setMode('register');
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load administrator status.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        if (!status.registrationEnabled) {
          setError(
            'Admin registration is currently disabled by an existing administrator.'
          );
          setMode('login');
          setSubmitting(false);
          return;
        }
        const payload = await registerAdminAccount({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        });
        onAuthenticated(payload);
      } else {
        const payload = await loginAdminAccount({
          email: email.trim(),
          password,
        });
        onAuthenticated(payload);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to authenticate administrator.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main
      id="main-content"
      className="min-h-screen bg-[#F7F7F7] px-4 py-10 flex flex-col items-center justify-center text-black"
    >
      <div className="w-full max-w-md space-y-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 hover:text-black transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Storefront</span>
        </button>

        <div className="bg-white border border-black rounded-xl overflow-hidden shadow-sm">
          <div className="bg-[#0A0A0A] text-white px-6 py-5 flex items-center gap-3.5">
            <img
              src={BRAND_LOGO}
              alt="aBOKI' Shop"
              className="w-10 h-10 object-contain border border-neutral-700 bg-black shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-base font-bold uppercase tracking-[0.14em]">
                aBOKI&apos; Admin Access
              </h1>
              <p className="text-xs text-neutral-300 mt-0.5">
                Protected management console for orders, catalog &amp; verification
              </p>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Mode Switch Tabs */}
            <div
              role="tablist"
              aria-label="Administrator authentication mode"
              className="grid grid-cols-2 gap-2 p-1 bg-neutral-100 rounded-lg border border-neutral-200"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                data-testid="admin-auth-tab-login"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`min-h-[40px] rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  mode === 'login'
                    ? 'bg-black text-white'
                    : 'text-neutral-700 hover:text-black'
                }`}
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Admin Sign In</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                data-testid="admin-auth-tab-register"
                disabled={!status.registrationEnabled}
                onClick={() => {
                  if (!status.registrationEnabled) return;
                  setMode('register');
                  setError(null);
                }}
                className={`min-h-[40px] rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  !status.registrationEnabled
                    ? 'text-neutral-400 cursor-not-allowed opacity-70'
                    : mode === 'register'
                      ? 'bg-black text-white'
                      : 'text-neutral-700 hover:text-black'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {status.registrationEnabled ? 'Register Admin' : 'Locked'}
                </span>
              </button>
            </div>

            {!status.registrationEnabled && (
              <div
                data-testid="admin-registration-locked-banner"
                className="p-3.5 rounded-lg bg-neutral-100 border border-neutral-300 flex items-start gap-2.5 text-xs text-neutral-800"
              >
                <ShieldCheck
                  className="w-4 h-4 text-black shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Admin registration is currently disabled in dashboard settings. Sign in with an existing administrator account.
                </span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                data-testid="admin-auth-error"
                className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
              >
                {error}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              data-testid="admin-auth-form"
              className="space-y-4"
            >
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="admin-auth-name"
                    className="block text-xs font-semibold text-neutral-800 mb-1.5"
                  >
                    Administrator Name *
                  </label>
                  <input
                    id="admin-auth-name"
                    data-testid="admin-auth-name-input"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Igis Odogwu"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:border-black"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-auth-email"
                  className="block text-xs font-semibold text-neutral-800 mb-1.5"
                >
                  Administrator Email *
                </label>
                <input
                  id="admin-auth-email"
                  data-testid="admin-auth-email-input"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="director@abokishop.com"
                  className="w-full min-h-[44px] px-3.5 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-auth-password"
                  className="block text-xs font-semibold text-neutral-800 mb-1.5"
                >
                  Password *
                </label>
                <div className="relative">
                  <input
                    id="admin-auth-password"
                    data-testid="admin-auth-password-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={
                      mode === 'register' ? 'new-password' : 'current-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[44px] pl-3.5 pr-11 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:border-black"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center text-neutral-600 hover:text-black"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                data-testid="admin-auth-submit-btn"
                className="w-full min-h-[46px] rounded-lg bg-black text-white text-xs font-bold uppercase tracking-[0.14em] hover:bg-neutral-800 transition-colors disabled:opacity-60"
              >
                {submitting
                  ? 'Verifying Credentials...'
                  : mode === 'register'
                    ? 'Create Admin Account & Enter Suite'
                    : 'Sign In to Admin Suite'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
