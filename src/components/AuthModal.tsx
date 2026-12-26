import { useState } from 'react';
import { X, Mail, Lock, User, Loader2, AlertCircle, Phone, Eye, EyeOff, CheckCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { supabase } from '../lib/supabase';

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
  const { t, language } = useLanguage();
  const isBangla = language === 'bn';

  const resetForm = () => { setEmail(''); setPhone(''); setPassword(''); setFullName(''); setError(null); setSuccess(null); };
  const switchMode = (m: Mode) => { resetForm(); setMode(m); };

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
        const authEmail = getAuthEmail();
        if (!authEmail || password.length < 6) throw new Error(isBangla ? 'সমস্ত তথ্য সঠিকভাবে পূরণ করুন।' : 'Please fill all fields correctly.');
        const { error } = await signUp(authEmail, password, fullName, signupMethod === 'phone' ? phone : undefined);
        if (error) throw error;
        setSuccess(isBangla ? 'অ্যাকাউন্ট তৈরি হয়েছে! লগইন করুন।' : 'Account created! Please sign in.');
        setTimeout(() => switchMode('signin'), 2000);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'An error occurred';
      setError(msg.includes('Invalid login') ? (isBangla ? 'ইমেইল বা পাসওয়ার্ড ভুল।' : 'Incorrect email or password.') : msg);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  const inputClass = "w-full pl-11 pr-4 py-3 bg-surface-800/50 border border-surface-700 rounded-xl text-white placeholder-surface-400 focus:outline-none focus:border-brand-500 transition-colors text-sm";

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-md glass rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between p-5 pb-0">
          <div className="flex items-center gap-3">
            {mode === 'forgot' && (
              <button onClick={() => switchMode('signin')} className="p-1.5 rounded-lg hover:bg-surface-800 transition-colors text-surface-400 hover:text-white">
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <h2 className="text-xl font-bold text-white">
                {mode === 'signin' ? (isBangla ? 'স্বাগতম!' : 'Welcome Back!')
                 : mode === 'signup' ? (isBangla ? 'অ্যাকাউন্ট তৈরি করুন' : 'Create Account')
                 : (isBangla ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot Password?')}
              </h2>
              <p className="text-surface-400 text-xs mt-0.5">
                {mode === 'signin' ? (isBangla ? 'Chameli-তে লগইন করুন' : 'Sign in to continue')
                 : mode === 'signup' ? (isBangla ? 'নতুন অ্যাকাউন্ট খুলুন' : 'Join Chameli today')
                 : (isBangla ? 'পুনরুদ্ধারের লিংক পাঠানো হবে' : 'We\'ll send you a reset link')}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-surface-800 transition-colors">
            <X className="w-5 h-5 text-surface-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          {/* Method tabs (signin + signup) */}
          {mode !== 'forgot' && (
            <div className="flex rounded-xl bg-surface-800/60 p-1 gap-1">
              <button type="button" onClick={() => setSignupMethod('email')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all ${signupMethod === 'email' ? 'bg-surface-700 text-white shadow' : 'text-surface-400 hover:text-white'}`}>
                <Mail className="w-3.5 h-3.5" />
                {isBangla ? 'ইমেইল' : 'Email'}
              </button>
              <button type="button" onClick={() => setSignupMethod('phone')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all ${signupMethod === 'phone' ? 'bg-surface-700 text-white shadow' : 'text-surface-400 hover:text-white'}`}>
                <Phone className="w-3.5 h-3.5" />
                {isBangla ? 'মোবাইল' : 'Phone'}
              </button>
            </div>
          )}

          {/* Feedback messages */}
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-sm">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              {success}
            </div>
          )}

          {/* Full name (signup only) */}
          {mode === 'signup' && (
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)}
                placeholder={isBangla ? 'পূর্ণ নাম' : 'Full Name'} required
                className={inputClass} />
            </div>
          )}

          {/* Email or phone */}
          {signupMethod === 'email' ? (
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder={isBangla ? 'ইমেইল ঠিকানা' : 'Email address'} required
                className={inputClass} />
            </div>
          ) : (
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                placeholder={isBangla ? 'মোবাইল নম্বর (01XXXXXXXXX)' : 'Phone number (01XXXXXXXXX)'} required
                className={inputClass} />
            </div>
          )}

          {/* Password (not for forgot) */}
          {mode !== 'forgot' && (
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
              <input type={showPassword ? 'text' : 'password'} value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isBangla ? 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)' : 'Password (min. 6 chars)'} required minLength={6}
                className="w-full pl-11 pr-11 py-3 bg-surface-800/50 border border-surface-700 rounded-xl text-white placeholder-surface-400 focus:outline-none focus:border-brand-500 transition-colors text-sm" />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-surface-400 hover:text-white transition-colors">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          )}

          {/* Forgot password link */}
          {mode === 'signin' && (
            <div className="text-right">
              <button type="button" onClick={() => switchMode('forgot')}
                className="text-xs text-brand-400 hover:text-brand-300 transition-colors">
                {isBangla ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot password?'}
              </button>
            </div>
          )}

          <button type="submit" disabled={loading || !!success}
            className="w-full btn-primary py-3 disabled:opacity-50 mt-1">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" />
              : mode === 'signin' ? (isBangla ? 'লগইন করুন' : 'Sign In')
              : mode === 'signup' ? (isBangla ? 'অ্যাকাউন্ট তৈরি করুন' : 'Create Account')
              : (isBangla ? 'রিসেট লিংক পাঠান' : 'Send Reset Link')}
          </button>

          <p className="text-center text-sm text-surface-400">
            {mode === 'signin' ? (
              <>
                {isBangla ? 'অ্যাকাউন্ট নেই?' : "Don't have an account?"}{' '}
                <button type="button" onClick={() => switchMode('signup')}
                  className="text-brand-400 hover:text-brand-300 font-medium">
                  {isBangla ? 'নিবন্ধন করুন' : 'Sign Up'}
                </button>
              </>
            ) : mode === 'signup' ? (
              <>
                {isBangla ? 'ইতিমধ্যে অ্যাকাউন্ট আছে?' : 'Already have an account?'}{' '}
                <button type="button" onClick={() => switchMode('signin')}
                  className="text-brand-400 hover:text-brand-300 font-medium">
                  {isBangla ? 'লগইন করুন' : 'Sign In'}
                </button>
              </>
            ) : null}
          </p>
        </form>
      </div>
    </div>
  );
}
