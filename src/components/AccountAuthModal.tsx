import { Eye, EyeOff, Lock, ShieldCheck, User, UserPlus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { BRAND_LOGO } from '../data/catalog';
import {
  CustomerAuthPayload,
  loginCustomerAccount,
  registerCustomerAccount,
} from '../services/apiClient';
import {
  validateAccountLogin,
  validateAccountRegistration,
} from '../utils/accountLogic';

interface AccountAuthModalProps {
  isOpen: boolean;
  reason?: 'checkout' | 'signin';
  onClose: () => void;
  onComplete: (payload: CustomerAuthPayload) => void;
}

const COUNTRY_OPTIONS = [
  'Rwanda',
  'Kenya',
  'Uganda',
  'Tanzania',
  'Burundi',
  'DR Congo',
  'United Kingdom',
  'Netherlands',
  'United States',
  'France',
  'Belgium',
];

export function AccountAuthModal({
  isOpen,
  reason = 'signin',
  onClose,
  onComplete,
}: AccountAuthModalProps) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [fullName, setFullName] = useState('');
  const [contact, setContact] = useState('');
  const [country, setCountry] = useState('Rwanda');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) {
      setPassword('');
      setShowPassword(false);
      setErrors({});
      setServerError(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (mode === 'register') {
      const validation = validateAccountRegistration(
        { fullName, contact, country, password },
        true
      );
      if (!validation.isValid) {
        setErrors(validation.errors);
        return;
      }
      setErrors({});
      setSubmitting(true);
      try {
        const payload = await registerCustomerAccount({
          fullName: fullName.trim(),
          contact: contact.trim(),
          country: country.trim() || 'Rwanda',
          password,
        });
        onComplete(payload);
      } catch (err) {
        setServerError(
          err instanceof Error ? err.message : 'Unable to create account.'
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const loginCheck = validateAccountLogin({ contact, password });
    if (!loginCheck.isValid) {
      setErrors(loginCheck.errors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const payload = await loginCustomerAccount({
        contact: contact.trim(),
        password,
      });
      onComplete(payload);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Invalid login credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.99 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md bg-white text-black border border-black shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto"
          >
            <div className="px-5 h-16 bg-black text-white flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={BRAND_LOGO}
                  alt="aBOKI' Shop"
                  className="w-8 h-8 object-contain border border-neutral-700 shrink-0"
                />
                <div className="min-w-0">
                  <h2
                    id="account-modal-title"
                    className="text-sm font-bold uppercase tracking-[0.14em] truncate"
                  >
                    {reason === 'checkout'
                      ? 'Client Account to Purchase'
                      : "Your aBOKI' Account"}
                  </h2>
                  <p className="text-[11px] text-neutral-300 truncate">
                    Track orders &amp; payment verification in real time
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close account modal"
                className="w-9 h-9 inline-flex items-center justify-center text-neutral-300 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div
                role="tablist"
                aria-label="Customer account action"
                className="grid grid-cols-2 gap-2 p-1 bg-neutral-100 rounded-lg border border-neutral-200"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  data-testid="acct-tab-register"
                  onClick={() => {
                    setMode('register');
                    setErrors({});
                    setServerError(null);
                  }}
                  className={`min-h-[38px] rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    mode === 'register'
                      ? 'bg-black text-white'
                      : 'text-neutral-700 hover:text-black'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Create Account</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  data-testid="acct-tab-login"
                  onClick={() => {
                    setMode('login');
                    setErrors({});
                    setServerError(null);
                  }}
                  className={`min-h-[38px] rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    mode === 'login'
                      ? 'bg-black text-white'
                      : 'text-neutral-700 hover:text-black'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign In</span>
                </button>
              </div>

              {reason === 'checkout' && (
                <div className="p-3 bg-[#F5F5F5] border border-neutral-200 flex items-start gap-2.5 text-xs text-neutral-700">
                  <ShieldCheck
                    className="w-4 h-4 text-black shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Sign in or create an account to place your MoMo order and track your verification PDF live.
                  </span>
                </div>
              )}

              {serverError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
                >
                  {serverError}
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                data-testid="account-auth-form"
                noValidate
                className="space-y-4"
              >
                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="acct-fullname"
                      className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                    >
                      Full Name *
                    </label>
                    <input
                      id="acct-fullname"
                      data-testid="acct-fullname-input"
                      type="text"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (errors.fullName) {
                          setErrors((p) => ({ ...p, fullName: '' }));
                        }
                      }}
                      placeholder="e.g. Aline Uwase"
                      className="w-full min-h-[44px] px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                    />
                    {errors.fullName && (
                      <p role="alert" className="text-xs font-semibold text-red-700 mt-1">
                        {errors.fullName}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="acct-contact"
                    className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  >
                    Email or Phone Number *
                  </label>
                  <input
                    id="acct-contact"
                    data-testid="acct-contact-input"
                    type="text"
                    value={contact}
                    onChange={(e) => {
                      setContact(e.target.value);
                      if (errors.contact) {
                        setErrors((p) => ({ ...p, contact: '' }));
                      }
                    }}
                    placeholder="email@domain.com or +250 788..."
                    className="w-full min-h-[44px] px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                  />
                  {errors.contact && (
                    <p role="alert" className="text-xs font-semibold text-red-700 mt-1">
                      {errors.contact}
                    </p>
                  )}
                </div>

                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="acct-country"
                      className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                    >
                      Country *
                    </label>
                    <input
                      id="acct-country"
                      data-testid="acct-country-input"
                      list="aboki-country-options"
                      type="text"
                      value={country}
                      onChange={(e) => {
                        setCountry(e.target.value);
                        if (errors.country) {
                          setErrors((p) => ({ ...p, country: '' }));
                        }
                      }}
                      placeholder="Rwanda"
                      className="w-full min-h-[44px] px-3.5 border border-neutral-300 text-sm focus:outline-none focus:border-black"
                    />
                    <datalist id="aboki-country-options">
                      {COUNTRY_OPTIONS.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                    {errors.country && (
                      <p role="alert" className="text-xs font-semibold text-red-700 mt-1">
                        {errors.country}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="acct-password"
                    className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  >
                    Password *
                  </label>
                  <div className="relative">
                    <input
                      id="acct-password"
                      data-testid="acct-password-input"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) {
                          setErrors((p) => ({ ...p, password: '' }));
                        }
                      }}
                      placeholder="Minimum 6 characters"
                      autoComplete={
                        mode === 'register' ? 'new-password' : 'current-password'
                      }
                      className="w-full min-h-[44px] pl-3.5 pr-11 border border-neutral-300 text-sm focus:outline-none focus:border-black"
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
                  {errors.password && (
                    <p role="alert" className="text-xs font-semibold text-red-700 mt-1">
                      {errors.password}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  data-testid="acct-submit-btn"
                  className="w-full min-h-[48px] rounded-full bg-black text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-neutral-800 transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <User className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'Authenticating...'
                      : mode === 'register'
                        ? reason === 'checkout'
                          ? 'Create Account & Checkout'
                          : 'Create Account & Enter Dashboard'
                        : reason === 'checkout'
                          ? 'Sign In & Continue Checkout'
                          : 'Sign In to Dashboard'}
                  </span>
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
