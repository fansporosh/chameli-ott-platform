import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle, Loader2, RefreshCw } from 'lucide-react';
import { paymentMessage, verifyPayment } from '../../lib/payments';
import { planText } from '../../lib/content';
import { supabase } from '../../lib/supabase';
import type { Payment } from '../../types/database';
import { BTN_MAIN, ErrorNote, INPUT, LABEL, PANEL } from './AdminModal';
import { PageHead, Toggle } from './AdminUI';

interface EpsSettings {
  enabled: boolean;
  mode: 'sandbox' | 'live';
  merchant_id: string;
  store_id: string;
  username: string;
  has_password: boolean;
  has_hash_key: boolean;
}

type PaymentRow = Payment & { email: string | null; full_name: string | null };

const STATUS: Record<Payment['status'], { label: string; color: string }> = {
  pending: { label: 'অপেক্ষমাণ', color: 'bg-surface-700 text-surface-100' },
  paid: { label: 'সফল', color: 'bg-emerald-500/15 text-emerald-300' },
  failed: { label: 'ব্যর্থ', color: 'bg-brand-500/20 text-brand-300' },
  cancelled: { label: 'বাতিল', color: 'bg-surface-800 text-surface-300' },
  review: { label: 'টাকা মেলেনি', color: 'bg-amber-400/15 text-amber-300' },
};

export default function AdminPayments() {
  const [settings, setSettings] = useState<EpsSettings | null>(null);
  const [password, setPassword] = useState('');
  const [hashKey, setHashKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    const { data, error } = await supabase.rpc('admin_list_payments');
    setListError(error ? 'পেমেন্টের তালিকা আনা যায়নি।' : null);
    setPayments((data as PaymentRow[]) || []);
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
      setPayments((rows) => rows.map((p) => (p.id === id ? { ...p, ...updated } : p)));
    } catch (err) {
      setListError(paymentMessage(err instanceof Error ? err.message : '', true));
    }
    setCheckingId(null);
  };

  return (
    <div className="space-y-8">
      <PageHead title="পেমেন্ট" text="EPS গেটওয়ের তথ্য দিন এবং কে কত টাকা দিয়েছেন দেখুন" />

      <form onSubmit={save} className={`${PANEL} space-y-5 p-5 sm:p-6`}>
        <h2 className="text-xl font-bold text-surface-50">EPS গেটওয়ে</h2>
        {!settings && !message && <Loader2 className="h-5 w-5 animate-spin text-logo" />}
        {settings && (
          <>
            <div className="flex items-center gap-3">
              <Toggle label="EPS পেমেন্ট চালু" value={settings.enabled} onChange={(v) => set('enabled', v)} />
              <span className="font-medium text-surface-50">EPS পেমেন্ট চালু</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="eps-mode" className={LABEL}>মোড</label>
                <select id="eps-mode" className={INPUT} value={settings.mode}
                  onChange={(e) => set('mode', e.target.value as EpsSettings['mode'])}>
                  <option value="sandbox">টেস্ট (Sandbox)</option>
                  <option value="live">লাইভ</option>
                </select>
                <p className="mt-1.5 text-sm text-surface-400">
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
            <p className="text-sm text-surface-400">
              সেভ করার পর Password ও Hash Key আর দেখানো হয় না। বদলাতে না চাইলে ঘর দুটি খালি রাখুন।
            </p>
          </>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={!settings || saving} className={BTN_MAIN}>{saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}</button>
          {message && (
            <p role="status" className={`flex items-center gap-1.5 text-sm ${message.ok ? 'text-emerald-300' : 'text-brand-300'}`}>
              {message.ok && <CheckCircle className="h-4 w-4" />}{message.text}
            </p>
          )}
        </div>
      </form>

      <section>
        <h2 className="mb-3 text-xl font-bold text-surface-50">সাম্প্রতিক পেমেন্ট</h2>
        {listError && <div className="mb-3"><ErrorNote>{listError}</ErrorNote></div>}
        <ul className={`${PANEL} divide-y divide-surface-800`}>
          {loading ? (
            [...Array(4)].map((_, i) => <li key={i} className="px-4 py-3 sm:px-5"><div className="h-12 skeleton" /></li>)
          ) : payments.length === 0 ? (
            <li className="px-5 py-14 text-center text-surface-400">{listError ? 'তালিকা আনা যায়নি' : 'এখনো কোনো পেমেন্ট হয়নি'}</li>
          ) : payments.map((p) => (
            <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 px-4 py-3 text-sm sm:px-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1.2fr)_minmax(0,1fr)_7rem_7rem]">
              <div className="min-w-0">
                <p className="truncate text-base font-medium leading-snug text-surface-50">{p.full_name || p.email || 'নাম পাওয়া যায়নি'}</p>
                {p.full_name && p.email && <p className="truncate text-surface-400">{p.email}</p>}
              </div>
              <p className="text-right text-lg font-bold text-surface-50 lg:order-last">৳{Number(p.amount).toLocaleString('bn-BD')}</p>
              <p className="text-surface-300">{new Date(p.created_at).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' })}</p>
              <p className="text-right text-surface-300 lg:text-left">
                <span className="block text-surface-100">{planText(p.plan_slug, true)}, {p.billing === 'yearly' ? '১ বছর' : '১ মাস'}</span>
                {p.provider === 'wallet' ? 'ওয়ালেট' : (p.payment_method || 'EPS')}{p.mode === 'sandbox' && ' (টেস্ট)'}
              </p>
              <div className="col-span-2 flex flex-wrap items-center gap-x-4 gap-y-1 lg:col-span-1">
                <span className={`whitespace-nowrap rounded px-2 py-1 font-medium ${STATUS[p.status].color}`}>{STATUS[p.status].label}</span>
                {p.provider === 'eps' && ['pending', 'failed', 'cancelled'].includes(p.status) && (
                  <button type="button" onClick={() => recheck(p.id)} disabled={checkingId !== null}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap py-1 text-surface-200 hover:text-surface-50 disabled:opacity-50">
                    <RefreshCw className={`h-4 w-4 text-logo ${checkingId === p.id ? 'animate-spin' : ''}`} />আবার যাচাই
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
