import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle, Loader2, RefreshCw, Save } from 'lucide-react';
import { paymentMessage, verifyPayment } from '../../lib/payments';
import { supabase } from '../../lib/supabase';
import type { Payment } from '../../types/database';

interface EpsSettings {
  enabled: boolean;
  mode: 'sandbox' | 'live';
  merchant_id: string;
  store_id: string;
  username: string;
  has_password: boolean;
  has_hash_key: boolean;
}

const STATUS: Record<Payment['status'], { label: string; color: string }> = {
  pending: { label: 'অপেক্ষমাণ', color: 'bg-yellow-500/20 text-yellow-300' },
  paid: { label: 'সফল', color: 'bg-emerald-500/20 text-emerald-300' },
  failed: { label: 'ব্যর্থ', color: 'bg-red-500/20 text-red-300' },
  cancelled: { label: 'বাতিল', color: 'bg-surface-700 text-surface-300' },
  review: { label: 'টাকা মেলেনি', color: 'bg-orange-500/20 text-orange-300' },
};

const INPUT = 'w-full rounded-xl border border-surface-700 bg-surface-800 px-3 py-2.5 text-sm text-white placeholder:text-surface-500 focus:border-brand-500 focus:outline-none';
const LABEL = 'mb-1.5 block text-xs font-semibold text-surface-400';
const PANEL = 'rounded-2xl border border-surface-800 bg-surface-900';

export default function AdminPayments() {
  const [settings, setSettings] = useState<EpsSettings | null>(null);
  const [password, setPassword] = useState('');
  const [hashKey, setHashKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    const { data, error } = await supabase.from('payments').select('*').order('created_at', { ascending: false }).limit(100);
    const rows = (data as Payment[]) || [];
    setListError(error ? 'পেমেন্টের তালিকা আনা যায়নি।' : null);
    setPayments(rows);
    const ids = [...new Set(rows.map((p) => p.user_id).filter(Boolean))];
    if (ids.length) {
      const { data: profiles } = await supabase.from('profiles').select('user_id, full_name').in('user_id', ids);
      setNames(Object.fromEntries((profiles || []).map((p) => [p.user_id, p.full_name || ''])));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    supabase.rpc('get_eps_settings').then(({ data, error }) => {
      if (error) setMessage({ ok: false, text: 'গেটওয়ের সেটিং আনা যায়নি।' });
      else setSettings(data as EpsSettings);
    });
    loadPayments();
  }, [loadPayments]);

  const set = <K extends keyof EpsSettings>(key: K, value: EpsSettings[K]) =>
    setSettings((s) => (s ? { ...s, [key]: value } : s));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setMessage(null);
    const { data, error } = await supabase.rpc('save_eps_settings', {
      p_enabled: settings.enabled,
      p_mode: settings.mode,
      p_merchant_id: settings.merchant_id,
      p_store_id: settings.store_id,
      p_username: settings.username,
      p_password: password || null,
      p_hash_key: hashKey || null,
    });
    if (error) {
      setMessage({
        ok: false,
        text: error.message === 'eps_details_missing'
          ? 'চালু করতে হলে পাঁচটি তথ্যই দিতে হবে।'
          : 'সেভ করা যায়নি। আবার চেষ্টা করুন।',
      });
    } else {
      setSettings(data as EpsSettings);
      setPassword('');
      setHashKey('');
      setMessage({ ok: true, text: 'সেভ হয়েছে।' });
    }
    setSaving(false);
  };

  const recheck = async (id: string) => {
    setCheckingId(id);
    setListError(null);
    try {
      const updated = await verifyPayment(id);
      setPayments((rows) => rows.map((p) => (p.id === id ? updated : p)));
    } catch (err) {
      setListError(paymentMessage(err instanceof Error ? err.message : '', true));
    }
    setCheckingId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">পেমেন্ট</h2>
        <p className="text-sm text-surface-400">EPS গেটওয়ের তথ্য দিন এবং কে কত টাকা দিয়েছেন দেখুন</p>
      </div>

      <form onSubmit={save} className={`${PANEL} space-y-5 p-5`}>
        <h3 className="font-semibold text-white">EPS গেটওয়ে</h3>
        {!settings && !message && <Loader2 className="h-5 w-5 animate-spin text-surface-400" />}
        {settings && (
          <>
            <label className="flex cursor-pointer items-center gap-3 text-sm text-white">
              <input type="checkbox" className="h-4 w-4 accent-brand-500" checked={settings.enabled}
                onChange={(e) => set('enabled', e.target.checked)} />
              EPS পেমেন্ট চালু
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="eps-mode" className={LABEL}>মোড</label>
                <select id="eps-mode" className={INPUT} value={settings.mode}
                  onChange={(e) => set('mode', e.target.value as EpsSettings['mode'])}>
                  <option value="sandbox">টেস্ট (Sandbox)</option>
                  <option value="live">লাইভ</option>
                </select>
                <p className="mt-1.5 text-xs text-surface-400">
                  {settings.mode === 'sandbox'
                    ? 'টেস্ট মোডে শুধু অ্যাডমিন EPS দিয়ে পেমেন্ট করতে পারবেন। আসল টাকা কাটবে না।'
                    : 'লাইভ মোডে গ্রাহকের কাছ থেকে আসল টাকা কাটা হবে।'}
                </p>
              </div>
              <div>
                <label htmlFor="eps-username" className={LABEL}>Username</label>
                <input id="eps-username" className={INPUT} autoComplete="off" value={settings.username}
                  onChange={(e) => set('username', e.target.value)} />
              </div>
              <div>
                <label htmlFor="eps-merchant" className={LABEL}>Merchant ID</label>
                <input id="eps-merchant" className={INPUT} autoComplete="off" value={settings.merchant_id}
                  onChange={(e) => set('merchant_id', e.target.value)} />
              </div>
              <div>
                <label htmlFor="eps-store" className={LABEL}>Store ID</label>
                <input id="eps-store" className={INPUT} autoComplete="off" value={settings.store_id}
                  onChange={(e) => set('store_id', e.target.value)} />
              </div>
              <div>
                <label htmlFor="eps-password" className={LABEL}>Password</label>
                <input id="eps-password" type="password" autoComplete="new-password" className={INPUT} value={password}
                  placeholder={settings.has_password ? 'সেভ করা আছে' : ''} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <div>
                <label htmlFor="eps-hash" className={LABEL}>Hash Key</label>
                <input id="eps-hash" type="password" autoComplete="new-password" className={INPUT} value={hashKey}
                  placeholder={settings.has_hash_key ? 'সেভ করা আছে' : ''} onChange={(e) => setHashKey(e.target.value)} />
              </div>
            </div>
            <p className="text-xs text-surface-400">
              সেভ করার পর Password ও Hash Key আর দেখানো হয় না। বদলাতে না চাইলে ঘর দুটি খালি রাখুন।
            </p>
          </>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={!settings || saving}
            className="flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600 disabled:opacity-50">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            সেভ করুন
          </button>
          {message && (
            <p role="status" className={`flex items-center gap-1.5 text-sm ${message.ok ? 'text-emerald-300' : 'text-red-300'}`}>
              {message.ok && <CheckCircle className="h-4 w-4" />}{message.text}
            </p>
          )}
        </div>
      </form>

      <section className={PANEL}>
        <h3 className="border-b border-surface-800 p-5 font-semibold text-white">সাম্প্রতিক পেমেন্ট</h3>
        {listError && <p role="alert" className="px-5 pt-4 text-sm text-red-300">{listError}</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs text-surface-400">
              <tr>
                {['সময়', 'ব্যবহারকারী', 'প্ল্যান', 'টাকা', 'মাধ্যম', 'অবস্থা', ''].map((h, i) => (
                  <th key={i} className="px-5 py-3 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-800 text-surface-200">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap px-5 py-3">{new Date(p.created_at).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td className="px-5 py-3">{(p.user_id && names[p.user_id]) || '—'}</td>
                  <td className="px-5 py-3">{p.plan_slug}, {p.billing === 'yearly' ? '১ বছর' : '১ মাস'}</td>
                  <td className="px-5 py-3">৳{Number(p.amount).toLocaleString('bn-BD')}</td>
                  <td className="px-5 py-3">
                    {p.provider === 'wallet' ? 'ওয়ালেট' : (p.payment_method || 'EPS')}
                    {p.mode === 'sandbox' && <span className="ml-1.5 text-xs text-surface-400">(টেস্ট)</span>}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ${STATUS[p.status].color}`}>{STATUS[p.status].label}</span>
                  </td>
                  <td className="px-5 py-3">
                    {p.provider === 'eps' && ['pending', 'failed', 'cancelled'].includes(p.status) && (
                      <button type="button" onClick={() => recheck(p.id)} disabled={checkingId !== null}
                        className="flex items-center gap-1.5 whitespace-nowrap text-xs text-surface-300 hover:text-white disabled:opacity-50">
                        <RefreshCw className={`h-3.5 w-3.5 ${checkingId === p.id ? 'animate-spin' : ''}`} />
                        আবার যাচাই
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && !listError && payments.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-surface-400">এখনো কোনো পেমেন্ট হয়নি</p>
          )}
        </div>
      </section>
    </div>
  );
}
