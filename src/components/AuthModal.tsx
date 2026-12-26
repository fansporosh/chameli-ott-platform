import { useEffect, useState } from 'react';
import { X, Loader2, AlertCircle, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { supabase } from '../lib/supabase';
import { suspendedText } from '../lib/account';
import { useSiteSettings } from '../hooks/useSiteSettings';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

type Mode = 'signin' | 'signup' | 'forgot';
type SignupMethod = 'email' | 'phone';

function phoneToEmail(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return `${digits}@chameli.user`;
}

export default function AuthModal({ open, onClose }: AuthModalProps) {
  const [mode, setMode] = useState<Mode>('signin');
  const [signupMethod, setSignupMethod] = useState<SignupMethod>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { signIn, signUp } = useAuth();
  const { settings } = useSiteSettings();
  const { language } = useLanguage();
  const isBangla = language === 'bn';

  const resetForm = () => { setEmail(''); setPhone(''); setPassword(''); setFullName(''); setError(null); setSuccess(null); };
  const switchMode = (m: Mode) => {
    resetForm();
    setMode(m);
    // A reset link can only go to an email address
    if (m === 'forgot') setSignupMethod('email');
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const getAuthEmail = () => signupMethod === 'phone' ? phoneToEmail(phone) : email;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'forgot') {
        const forgotEmail = signupMethod === 'phone' ? phoneToEmail(phone) : email;
        const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail);
        if (error) throw error;
        setSuccess(isBangla ? 'পাসওয়ার্ড রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে।' : 'Password reset link sent to your email.');
      } else if (mode === 'signin') {
        const authEmail = signupMethod === 'phone' ? phoneToEmail(phone) : email;
        const { error } = await signIn(authEmail, password);
        if (error) throw error;
        onClose();
      } else {
        if (!settings.allow_signup) throw new Error(isBangla ? 'নতুন অ্যাকাউন্ট খোলা এখন বন্ধ আছে।' : 'New accounts are closed for now.');
        const authEmail = getAuthEmail();
        if (!authEmail || password.length < 6) throw new Error(isBangla ? 'সমস্ত তথ্য সঠিকভাবে পূরণ করুন।' : 'Please fill all fields correctly.');
        const { error } = await signUp(authEmail, password, fullName, signupMethod === 'phone' ? phone : undefined);
        if (error) throw error;
        setSuccess(isBangla ? 'অ্যাকাউন্ট তৈরি হয়েছে! এবার সাইন ইন করুন।' : 'Account created! Please sign in.');
        setTimeout(() => switchMode('signin'), 2000);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'An error occurred';
      if ((err as { code?: string }).code === 'user_banned') setError(suspendedText(isBangla));
      else setError(msg.includes('Invalid login') ? (isBangla ? 'ইমেইল বা পাসওয়ার্ড ভুল।' : 'Incorrect email or password.') : msg);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  const title = {
    signin: isBangla ? 'সাইন ইন' : 'Sign in',
    signup: isBangla ? 'অ্যাকাউন্ট তৈরি করুন' : 'Create account',
    forgot: isBangla ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot your password?',
  }[mode];
  const submitLabel = {
    signin: isBangla ? 'সাইন ইন করুন' : 'Sign in',
    signup: isBangla ? 'অ্যাকাউন্ট তৈরি করুন' : 'Create account',
    forgot: isBangla ? 'রিসেট লিংক পাঠান' : 'Send reset link',
  }[mode];
  const textLink = 'font-semibold text-surface-50 underline underline-offset-4 hover:text-brand-400';

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-surface-950/80" onClick={onClose} />

      {/* Rises from the bottom on phones, centred from sm up */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative max-h-[92svh] w-full overflow-y-auto rounded-t-2xl border border-surface-700 bg-surface-900 p-5 pb-8 shadow-2xl sm:max-w-md sm:rounded-lg sm:p-7"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-surface-50">{title}</h2>
            {mode === 'forgot' && (
              <p className="mt-1 text-surface-300">
                {isBangla ? 'আপনার ইমেইলে একটি রিসেট লিংক পাঠানো হবে।' : 'We will email you a link to reset it.'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isBangla ? 'বন্ধ করুন' : 'Close'}
            className="-mr-2 -mt-1 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-surface-300 hover:bg-surface-800 hover:text-surface-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode !== 'forgot' && (
            <div role="group" aria-label={isBangla ? 'কী দিয়ে' : 'Use'} className="flex gap-2">
              {(['email', 'phone'] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  aria-pressed={signupMethod === method}
                  onClick={() => setSignupMethod(method)}
                  className={`chip flex-1 ${signupMethod === method ? 'chip-active' : ''}`}
                >
                  {method === 'email' ? (isBangla ? 'ইমেইল' : 'Email') : (isBangla ? 'মোবাইল' : 'Phone')}
                </button>
              ))}
            </div>
          )}

          {error && (
            <p role="alert" className="flex items-start gap-2 text-sm font-medium text-brand-400">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              {error}
            </p>
          )}
          {success && (
            <p role="status" className="flex items-start gap-2 text-sm font-medium text-emerald-300">
              <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              {success}
            </p>
          )}

          {mode === 'signup' && (
            <label className="block">
              <span className="field-label">{isBangla ? 'পূর্ণ নাম' : 'Full name'}</span>
              <input type="text" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="field !bg-surface-950" />
            </label>
          )}

          {signupMethod === 'email' ? (
            <label className="block">
              <span className="field-label">{isBangla ? 'ইমেইল ঠিকানা' : 'Email address'}</span>
              <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="field !bg-surface-950" />
            </label>
          ) : (
            <label className="block">
              <span className="field-label">{isBangla ? 'মোবাইল নম্বর' : 'Phone number'}</span>
              <input type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" required className="field !bg-surface-950" />
            </label>
          )}

          {mode !== 'forgot' && (
            <label className="block">
              <span className="field-label">
                {mode === 'signup'
                  ? (isBangla ? 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)' : 'Password (at least 6 characters)')
                  : (isBangla ? 'পাসওয়ার্ড' : 'Password')}
              </span>
              <span className="relative block">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="field !bg-surface-950 !pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? (isBangla ? 'পাসওয়ার্ড লুকান' : 'Hide password') : (isBangla ? 'পাসওয়ার্ড দেখান' : 'Show password')}
                  className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-surface-400 hover:text-surface-50"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </span>
            </label>
          )}

          <button type="submit" disabled={loading || !!success} className="btn-primary w-full disabled:opacity-60">
            {loading && <Loader2 className="h-5 w-5 animate-spin" />}
            {submitLabel}
          </button>

          {mode === 'signin' && (
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-2 text-surface-300">
              {settings.allow_signup ? (
                <p>
                  {isBangla ? 'অ্যাকাউন্ট নেই?' : 'No account?'}{' '}
                  <button type="button" onClick={() => switchMode('signup')} className={textLink}>
                    {isBangla ? 'তৈরি করুন' : 'Create one'}
                  </button>
                </p>
              ) : (
                <p>{isBangla ? 'নতুন অ্যাকাউন্ট খোলা এখন বন্ধ আছে।' : 'New accounts are closed for now.'}</p>
              )}
              <button type="button" onClick={() => switchMode('forgot')} className={textLink}>
                {isBangla ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot password?'}
              </button>
            </div>
          )}
          {mode !== 'signin' && (
            <button type="button" onClick={() => switchMode('signin')} className={textLink}>
              {mode === 'signup'
                ? (isBangla ? 'অ্যাকাউন্ট আছে? সাইন ইন করুন' : 'Have an account? Sign in')
                : (isBangla ? 'সাইন ইনে ফিরে যান' : 'Back to sign in')}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
