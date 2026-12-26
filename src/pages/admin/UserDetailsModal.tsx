import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Ban, Crown, Minus, MonitorSmartphone, Plus, RotateCcw, Shield, Wallet } from 'lucide-react';
import {
  accountName, adjustWallet, bnDate, bnDateTime, bnNumber, setSuspended, taka, userDetails,
  type AdminUser, type UserDetails, type WalletTransaction,
} from '../../lib/adminUsers';
import { planText } from '../../lib/content';
import { newId } from '../../lib/id';
import AdminModal, { BTN_DANGER, BTN_MAIN, BTN_PLAIN, ErrorNote, INPUT, LABEL } from './AdminModal';

const KINDS: Record<WalletTransaction['kind'], string> = {
  admin_credit: 'অ্যাডমিন যোগ করেছেন',
  admin_debit: 'অ্যাডমিন কেটেছেন',
  topup: 'টপ আপ',
  purchase: 'কেনাকাটা',
  refund: 'ফেরত',
};

interface UserDetailsModalProps {
  user: AdminUser;
  onClose: () => void;
  onChanged: () => void;
}

export default function UserDetailsModal({ user, onClose, onChanged }: UserDetailsModalProps) {
  const [details, setDetails] = useState<UserDetails | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    userDetails(user.user_id).then(setDetails).catch((err: Error) => setError(err.message));
  }, [user.user_id]);
  useEffect(load, [load]);

  const changed = () => { load(); onChanged(); };

  return (
    <AdminModal wide title={user.full_name || accountName(user.email, user.phone)} onClose={onClose}>
      <div className="space-y-6">
        <ErrorNote>{error}</ErrorNote>

        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-[minmax(0,1.7fr)_1fr_1fr_1fr] [&>:first-child]:col-span-2 sm:[&>:first-child]:col-span-1">
          {[
            ['অ্যাকাউন্ট', accountName(user.email, user.phone)],
            ['মোবাইল', user.phone || '—'],
            ['যোগ দিয়েছেন', bnDate(user.created_at)],
            ['শেষ সাইন ইন', bnDate(user.last_sign_in_at)],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-sm text-surface-400">{label}</dt>
              <dd className="text-white break-words">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid sm:grid-cols-2 gap-4 items-start">
          <section className="rounded-lg bg-surface-800/60 p-4 sm:p-5">
            <h4 className="mb-2 text-lg font-semibold text-surface-50 flex items-center gap-2"><Crown className="h-5 w-5 text-logo" />প্যাকেজ</h4>
            {user.subscribed ? (
              <p className="text-sm text-surface-300">
                <span className="block text-lg font-semibold text-white">{planText(user.plan_name || user.plan_slug || '', true)}</span>
                {bnDate(user.subscription_end)} পর্যন্ত চালু
              </p>
            ) : (
              <p className="text-sm text-surface-400">
                কোনো সাবস্ক্রিপশন চালু নেই
                {user.plan_name && user.subscription_end && `। আগে ছিল ${planText(user.plan_name, true)}, ${bnDate(user.subscription_end)} পর্যন্ত।`}
              </p>
            )}
          </section>

          <section className="rounded-lg bg-surface-800/60 p-4 sm:p-5">
            <h4 className="mb-2 text-lg font-semibold text-surface-50 flex items-center gap-2">
              <MonitorSmartphone className="h-5 w-5 text-logo" />ডিভাইস
              {details && <span className="text-surface-400 font-normal">{bnNumber(details.devices.length)}টি</span>}
            </h4>
            {!details ? <div className="h-10 skeleton rounded-lg" /> : details.devices.length === 0 ? (
              <p className="text-sm text-surface-400">গত ৩০ দিনে কোনো ডিভাইস দেখা যায়নি</p>
            ) : (
              <ul className="space-y-1.5 max-h-40 overflow-y-auto">
                {details.devices.map((device, i) => (
                  <li key={i} className="flex justify-between gap-3 text-sm">
                    <span className="text-white">{device.label || 'অজানা ডিভাইস'}</span>
                    <span className={device.watching ? 'text-emerald-300' : 'text-surface-400'}>
                      {device.watching ? 'এখন দেখছেন' : bnDateTime(device.last_seen)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-sm text-surface-400">গত ৩০ দিনে সাইন ইন করা ব্রাউজারের হিসাব</p>
          </section>
        </div>

        <WalletSection user={user} details={details} onChanged={changed} />
        <SuspendSection user={user} onChanged={changed} />
      </div>
    </AdminModal>
  );
}

function WalletSection({ user, details, onChanged }: { user: AdminUser; details: UserDetails | null; onChanged: () => void }) {
  const [direction, setDirection] = useState<1 | -1>(1);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // One id per payment, so pressing again after a lost connection cannot pay twice
  const [requestId, setRequestId] = useState(newId);

  const value = Number(amount);
  const valid = /^\d+(\.\d{1,2})?$/.test(amount) && value > 0 && value <= 100000 && (direction === 1 || !!note.trim());
  const edit = (change: () => void) => { change(); setConfirming(false); setMessage(null); setError(null); setRequestId(newId()); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || saving) return;
    if (!confirming) { setConfirming(true); return; }
    setSaving(true);
    setError(null);
    try {
      const balance = await adjustWallet(user.user_id, direction * value, note, requestId);
      setMessage(`${direction === 1 ? 'যোগ' : 'কাটা'} হয়েছে। এখন ব্যালেন্স ${taka(balance)}।`);
      setAmount(''); setNote(''); setConfirming(false); setRequestId(newId());
      onChanged();
    } catch (err) {
      setError((err as Error).message);
    }
    setSaving(false);
  };

  return (
    <section className="rounded-lg bg-surface-800/60 p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-lg font-semibold text-surface-50 flex items-center gap-2"><Wallet className="h-5 w-5 text-logo" />ওয়ালেট</h4>
        <span className="text-2xl font-bold text-surface-50">{taka(user.balance)}</span>
      </div>

      <form onSubmit={submit} className="space-y-3">
        <div className="flex gap-2">
          {([[1, 'টাকা যোগ', Plus], [-1, 'টাকা কাটা', Minus]] as const).map(([dir, label, Icon]) => (
            <button key={dir} type="button" aria-pressed={direction === dir} onClick={() => edit(() => setDirection(dir))}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border ${direction === dir ? 'border-surface-50 text-surface-50' : 'border-surface-700 text-surface-300 hover:text-surface-50'}`}>
              <Icon className="h-4 w-4 text-logo" />{label}
            </button>
          ))}
        </div>
        <div className="grid sm:grid-cols-[10rem_1fr] gap-3">
          <label>
            <span className={LABEL}>পরিমাণ (টাকা)</span>
            <input type="number" inputMode="decimal" min="0.01" max="100000" step="0.01" className={INPUT} value={amount} placeholder="500"
              onChange={(e) => edit(() => setAmount(e.target.value))} />
          </label>
          <label>
            <span className={LABEL}>{direction === 1 ? 'নোট (ঐচ্ছিক)' : 'কারণ *'}</span>
            <input className={INPUT} maxLength={300} value={note} placeholder={direction === 1 ? 'যেমন: নগদ টাকা পেয়েছি' : 'যেমন: ভুলে বেশি যোগ হয়েছিল'}
              onChange={(e) => edit(() => setNote(e.target.value))} />
          </label>
        </div>
        <ErrorNote>{error}</ErrorNote>
        {message && <p role="status" className="text-sm text-emerald-300">{message}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={!valid || saving} className={BTN_MAIN}>
            {saving ? 'হচ্ছে...' : confirming
              ? `নিশ্চিত করুন: ${taka(value)} ${direction === 1 ? 'যোগ' : 'কাটা'}`
              : direction === 1 ? 'ব্যালেন্স যোগ করুন' : 'ব্যালেন্স কাটুন'}
          </button>
          {confirming && !saving && <button type="button" onClick={() => setConfirming(false)} className={BTN_PLAIN}>বাতিল</button>}
        </div>
      </form>

      {details && details.transactions.length > 0 && (
        <div>
          <p className="font-medium text-surface-200 mb-1">সর্বশেষ লেনদেন</p>
          <ul className="divide-y divide-surface-700/60 max-h-52 overflow-y-auto">
            {details.transactions.map((tx) => (
              <li key={tx.id} className="flex justify-between gap-4 py-2 text-sm">
                <span className="min-w-0">
                  <span className="text-white">{KINDS[tx.kind]}</span>
                  {tx.note && <span className="text-surface-400">: {tx.note}</span>}
                  <span className="block text-sm text-surface-400 break-all">{bnDateTime(tx.created_at)}{tx.created_by && `, ${accountName(tx.created_by)}`}</span>
                </span>
                <span className="text-right flex-shrink-0">
                  <span className={`font-semibold ${tx.amount > 0 ? 'text-emerald-300' : 'text-brand-300'}`}>{tx.amount > 0 ? '+' : '−'}{taka(Math.abs(tx.amount))}</span>
                  <span className="block text-sm text-surface-400">ব্যালেন্স {taka(tx.balance_after)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function SuspendSection({ user, onChanged }: { user: AdminUser; onChanged: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = async (suspended: boolean) => {
    setSaving(true);
    setError(null);
    try {
      await setSuspended(user.user_id, suspended, reason);
      setConfirming(false);
      setReason('');
      onChanged();
    } catch (err) {
      setError((err as Error).message);
    }
    setSaving(false);
  };

  if (user.is_admin) {
    return (
      <p className="flex items-start gap-2 text-sm text-surface-400">
        <Shield className="mt-0.5 h-4 w-4 text-logo flex-shrink-0" />
        <span>এই ব্যবহারকারী একজন অ্যাডমিন, তাই স্থগিত করা যায় না। <Link to="/admin/settings?tab=admins" className="text-surface-50 underline underline-offset-4">অ্যাডমিন তালিকা</Link></span>
      </p>
    );
  }

  return (
    <section className="rounded-lg bg-brand-500/10 p-4 sm:p-5 space-y-3">
      <h4 className="text-lg font-semibold text-surface-50 flex items-center gap-2"><Ban className="h-5 w-5 text-brand-400" />অ্যাকাউন্ট স্থগিত</h4>
      {user.suspended ? (
        <>
          <p className="text-sm text-surface-300">
            {bnDate(user.suspended_at)} থেকে স্থগিত।{user.suspended_reason && ` কারণ: ${user.suspended_reason}`}
          </p>
          <button type="button" disabled={saving} onClick={() => change(false)} className={BTN_PLAIN}>
            <RotateCcw className="w-4 h-4" />{saving ? 'হচ্ছে...' : 'আবার চালু করুন'}
          </button>
        </>
      ) : confirming ? (
        <>
          <label className="block">
            <span className={LABEL}>কারণ (ঐচ্ছিক, শুধু অ্যাডমিন দেখবেন)</span>
            <input autoFocus className={INPUT} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={saving} onClick={() => change(true)} className={BTN_DANGER}>{saving ? 'হচ্ছে...' : 'হ্যাঁ, স্থগিত করুন'}</button>
            <button type="button" disabled={saving} onClick={() => setConfirming(false)} className={BTN_PLAIN}>বাতিল</button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-surface-400">স্থগিত করলে সব ডিভাইস থেকে সাইন আউট হবে এবং আর সাইন ইন করা যাবে না। ওয়ালেট ও সাবস্ক্রিপশনের তথ্য থেকে যাবে।</p>
          <button type="button" onClick={() => setConfirming(true)} className={BTN_DANGER}><Ban className="w-4 h-4" />স্থগিত করুন</button>
        </>
      )}
      <ErrorNote>{error}</ErrorNote>
    </section>
  );
}
