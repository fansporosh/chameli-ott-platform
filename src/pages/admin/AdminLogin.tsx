import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAdmin } from '../../hooks/useAdmin';
import Logo from '../../components/Logo';
import { ErrorNote } from './AdminModal';

export default function AdminLogin() {
  const { isAdmin, login } = useAdmin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAdmin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(email, password);
    if (result === 'invalid') {
      setError('ইমেইল বা পাসওয়ার্ড ভুল হয়েছে।');
    } else if (result === 'not_admin') {
      setError('এই অ্যাকাউন্টের অ্যাডমিন অনুমতি নেই।');
    } else if (result === 'error') {
      setError('লগইন করা যায়নি। আবার চেষ্টা করুন।');
    }
    setLoading(false);
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface-950 px-4 py-10">
      <div className="w-full max-w-sm">
        <Logo className="mx-auto h-14" />
        <h1 className="mt-8 text-center text-3xl font-bold text-surface-50 [font-stretch:88%]">অ্যাডমিন লগইন</h1>
        <p className="mt-1 text-center text-surface-300">কন্টেন্ট, ব্যবহারকারী ও সাইটের সেটিংস এখান থেকে চালান</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <label className="block">
            <span className="field-label">ইমেইল</span>
            <span className="relative block">
              <Mail className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-logo" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username"
                placeholder="admin@chameli.tv" required className="field pl-11" />
            </span>
          </label>

          <div>
            <label htmlFor="admin-password" className="field-label">পাসওয়ার্ড</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-logo" />
              <input id="admin-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password" required className="field pl-11 pr-12" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-surface-300 hover:text-surface-50">
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <ErrorNote>{error}</ErrorNote>

          <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
            {loading ? 'লগইন হচ্ছে...' : 'লগইন করুন'}
          </button>
        </form>

        <p className="mt-8 text-center text-sm">
          <Link to="/" className="text-surface-300 underline-offset-4 hover:text-surface-50 hover:underline">সাইটে ফিরে যান</Link>
        </p>
      </div>
    </main>
  );
}
