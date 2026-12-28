import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle, Loader2, Mail } from 'lucide-react';
import AuthModal from '../components/AuthModal';
import Logo from '../components/Logo';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useSiteSettings } from '../hooks/useSiteSettings';
import { dropLocalSession } from '../lib/account';
import { supabase } from '../lib/supabase';

type Problem = 'password' | 'admin' | 'suspended' | 'failed';

const PROBLEMS: Record<Problem, { bn: string; en: string }> = {
  password: { bn: 'পাসওয়ার্ড ভুল। আবার লিখুন।', en: 'That password is not correct. Please try again.' },
  admin: {
    bn: 'অ্যাডমিন অ্যাকাউন্ট এখানে মোছা যায় না। আগে অন্য একজন অ্যাডমিনকে আপনার অ্যাডমিন অধিকার সরাতে বলুন।',
    en: 'An admin account cannot be deleted here. Ask another admin to remove your admin rights first.',
  },
  suspended: {
    bn: 'এই অ্যাকাউন্ট স্থগিত আছে, তাই এখানে মোছা যাচ্ছে না। সাপোর্টে যোগাযোগ করুন।',
    en: 'This account is suspended, so it cannot be deleted here. Please contact support.',
  },
  failed: { bn: 'অ্যাকাউন্ট মোছা যায়নি। আবার চেষ্টা করুন।', en: 'Your account was not deleted. Please try again.' },
};

/** Google Play links here, so it has to explain everything without the app and without signing in. */
export default function DeleteAccountPage() {
  const { user, loading } = useAuth();
  const { language, t } = useLanguage();
  const { settings } = useSiteSettings();
  const isBangla = language === 'bn';
  const [authOpen, setAuthOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [deleted, setDeleted] = useState(false);

  // Phone sign-ups get a made-up address
  const account = user?.email?.replace(/@chameli\.user$/, '') ?? '';

  const remove = async (event: FormEvent) => {
    event.preventDefault();
    if (!user?.email) return;
    setBusy(true);
    setProblem(null);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: user.email, password });
      if (signInError) {
        setProblem(signInError.code === 'invalid_credentials' ? 'password' : signInError.code === 'user_banned' ? 'suspended' : 'failed');
        return;
      }
      const { error } = await supabase.rpc('delete_own_account');
      if (error) {
        setProblem(error.message === 'admin_account' ? 'admin' : error.message === 'suspended' ? 'suspended' : 'failed');
        return;
      }
      setDeleted(true);
      await dropLocalSession();
    } catch {
      setProblem('failed');
    } finally {
      setPassword('');
      setBusy(false);
    }
  };

  if (deleted) {
    return (
      <div role="status" className="mx-auto flex min-h-[80svh] max-w-xl flex-col items-center justify-center gap-5 px-4 pb-16 pt-24 text-center">
        <CheckCircle className="h-12 w-12 text-emerald-300" />
        <h1 className="page-title">{isBangla ? 'আপনার অ্যাকাউন্ট মুছে ফেলা হয়েছে' : 'Your account has been deleted'}</h1>
        <Link to="/" className="btn-primary">{isBangla ? 'হোমে যান' : 'Go to home'}</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 pb-16 pt-24 sm:px-6">
      <Logo />
      <h1 className="page-title mt-5">{isBangla ? 'Chameli অ্যাকাউন্ট মুছে ফেলুন' : 'Delete your Chameli account'}</h1>
      <p className="mt-3 text-lg text-surface-200">
        {isBangla
          ? 'Chameli ওয়েবসাইট ও অ্যাপে একই অ্যাকাউন্ট চলে। এখান থেকে মুছলে দুই জায়গা থেকেই মুছে যায়, অ্যাপ লাগে না।'
          : 'The Chameli website and app use the same account. Deleting it here removes it from both, and you do not need the app.'}
      </p>

      <section className="mt-8 rounded-lg bg-surface-900 p-5 sm:p-6">
        {loading ? (
          <div className="skeleton h-28" aria-hidden="true" />
        ) : user ? (
          <form onSubmit={remove} className="space-y-4">
            <h2 className="section-title">{isBangla ? 'আমার অ্যাকাউন্ট মুছুন' : 'Delete my account'}</h2>
            <p className="break-words text-surface-200">
              {isBangla ? 'যে অ্যাকাউন্ট মুছবে: ' : 'Account to delete: '}
              <strong className="font-semibold text-surface-50">{account}</strong>
            </p>
            <input type="hidden" name="username" autoComplete="username" value={user.email ?? ''} readOnly />
            <label className="block">
              <span className="field-label">{isBangla ? 'নিশ্চিত করতে পাসওয়ার্ড আবার লিখুন' : 'Enter your password again to confirm'}</span>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field !bg-surface-950"
              />
            </label>
            {problem && (
              <p role="alert" className="flex items-start gap-2 font-medium text-brand-400">
                <AlertCircle className="mt-1 h-4 w-4 flex-shrink-0" />
                {PROBLEMS[problem][isBangla ? 'bn' : 'en']}
              </p>
            )}
            <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60 sm:w-auto">
              {busy && <Loader2 className="h-5 w-5 animate-spin" />}
              {isBangla ? 'চিরতরে মুছে ফেলুন' : 'Delete for good'}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <h2 className="section-title">{isBangla ? 'মুছতে সাইন ইন করুন' : 'Sign in to delete your account'}</h2>
            <ol className="list-decimal space-y-1.5 pl-6 text-surface-200">
              <li>{isBangla ? 'যে অ্যাকাউন্ট মুছতে চান, সেটি দিয়ে সাইন ইন করুন।' : 'Sign in with the account you want to delete.'}</li>
              <li>{isBangla ? 'এই পেজেই পাসওয়ার্ড আবার লিখুন।' : 'Enter your password again on this page.'}</li>
              <li>{isBangla ? '“চিরতরে মুছে ফেলুন” চাপুন। সঙ্গে সঙ্গে মুছে যাবে।' : 'Press “Delete for good”. The account is deleted straight away.'}</li>
            </ol>
            <button type="button" onClick={() => setAuthOpen(true)} className="btn-primary w-full sm:w-auto">{t('nav.signIn')}</button>
          </div>
        )}
      </section>

      <div className="mt-8 space-y-8 text-base leading-relaxed text-surface-200 sm:text-lg">
        <Facts title={isBangla ? 'যা মুছে যাবে' : 'What is deleted'}>
          <li>{isBangla ? 'নাম, ইমেইল, মোবাইল নম্বর ও পাসওয়ার্ড' : 'Your name, email address, phone number and password'}</li>
          <li>{isBangla ? 'ওয়াচলিস্ট, দেখার ইতিহাস, রিভিউ ও ডিভাইসের তালিকা' : 'Your watchlist, watch history, reviews and list of devices'}</li>
          <li>{isBangla ? 'চালু সাবস্ক্রিপশনের বাকি মেয়াদ ও ওয়ালেটের টাকা। আগে ব্যবহার করুন, অথবা সাপোর্টে যোগাযোগ করুন।' : 'The time left on a subscription and the money in your wallet. Use them first, or contact support.'}</li>
        </Facts>
        <Facts title={isBangla ? 'যা থেকে যাবে' : 'What is kept'}>
          <li>{isBangla ? 'পেমেন্ট ও ওয়ালেট লেনদেনের হিসাব: তারিখ, পরিমাণ ও লেনদেন নম্বর। এগুলো আর আপনার অ্যাকাউন্টের সঙ্গে যুক্ত থাকে না।' : 'Records of payments and wallet movements: date, amount and transaction number. They are no longer linked to your account.'}</li>
          <li>{isBangla ? 'পেমেন্ট কোম্পানি নিজেদের নিয়মে তাদের কাছে থাকা হিসাব রাখতে পারে।' : 'The payment company may keep its own records under its own rules.'}</li>
        </Facts>
        <p className="font-medium text-surface-50">{isBangla ? 'মুছে ফেলা অ্যাকাউন্ট আর ফেরানো যায় না।' : 'A deleted account cannot be brought back.'}</p>

        {settings.support_email && (
          <section className="space-y-2">
            <h2 className="text-xl font-bold text-surface-50">{isBangla ? 'সাইন ইন করতে পারছেন না?' : 'Cannot sign in?'}</h2>
            <p>
              {isBangla
                ? 'অ্যাকাউন্টের ইমেইল বা মোবাইল নম্বর লিখে আমাদের ইমেইল করুন। অ্যাকাউন্টটি আপনার কি না যাচাই করে আমরা মুছে দেব।'
                : 'Email us the email address or phone number of the account. We will check that it is yours and delete it for you.'}
            </p>
            <a
              href={`mailto:${settings.support_email}?subject=${encodeURIComponent(isBangla ? 'অ্যাকাউন্ট মুছে ফেলার অনুরোধ' : 'Account deletion request')}`}
              className="inline-flex items-center gap-2 break-all font-semibold text-surface-50 underline underline-offset-4 hover:text-brand-400"
            >
              <Mail className="h-5 w-5 flex-shrink-0 text-logo" />{settings.support_email}
            </a>
          </section>
        )}
      </div>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}

function Facts({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-xl font-bold text-surface-50">{title}</h2>
      <ul className="list-disc space-y-1.5 pl-6 marker:text-surface-500">{children}</ul>
    </section>
  );
}
