import { useState, useEffect, useCallback } from 'react';
import { Search, Shield, UserMinus, UserPlus } from 'lucide-react';
import { useAdmin } from '../../hooks/useAdmin';
import {
  accountName, bnDateTime, listUsers, recentActions, setAdmin, taka,
  type AdminAction, type AdminUser,
} from '../../lib/adminUsers';
import AdminModal, { BTN_DANGER, BTN_MAIN, BTN_PLAIN, ErrorNote, INPUT } from './AdminModal';

function actionText({ action, target_email, details }: AdminAction): string {
  const target = target_email ? accountName(target_email) : 'মুছে ফেলা অ্যাকাউন্ট';
  switch (action) {
    case 'admin_added': return `${target} কে অ্যাডমিন করেছেন`;
    case 'admin_removed': return `${target} কে অ্যাডমিন থেকে সরিয়েছেন`;
    case 'user_suspended': return `${target} কে স্থগিত করেছেন`;
    case 'user_unsuspended': return `${target} কে আবার চালু করেছেন`;
    case 'wallet_adjusted': {
      const amount = details.amount ?? 0;
      return amount > 0
        ? `${target} এর ওয়ালেটে ${taka(amount)} যোগ করেছেন`
        : `${target} এর ওয়ালেট থেকে ${taka(-amount)} কেটেছেন`;
    }
    default: return `${action}: ${target}`;
  }
}

/** The "Admins" tab of the settings page. */
export default function AdminManagers() {
  const { email: myEmail } = useAdmin();
  const [admins, setAdmins] = useState<AdminUser[] | null>(null);
  const [actions, setActions] = useState<AdminAction[]>([]);
  const [search, setSearch] = useState('');
  const [found, setFound] = useState<AdminUser[] | null>(null);
  const [confirm, setConfirm] = useState<AdminUser | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [rows, log] = await Promise.all([listUsers('', 'admins', 100), recentActions(15)]);
      setAdmins(rows);
      setActions(log);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const text = search.trim();
    if (text.length < 2) { setFound(null); return; }
    let cancelled = false;
    const timer = setTimeout(() => {
      listUsers(text, '', 8)
        .then((rows) => { if (!cancelled) setFound(rows); })
        .catch((err: Error) => { if (!cancelled) setError(err.message); });
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [search]);

  const closeConfirm = useCallback(() => setConfirm(null), []);

  const apply = async () => {
    if (!confirm) return;
    setSaving(true);
    setError(null);
    try {
      await setAdmin(confirm.user_id, !confirm.is_admin);
      setSearch('');
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
    setConfirm(null);
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold text-white">অ্যাডমিন</h3>
        <p className="text-sm text-surface-400">অ্যাডমিনরা কন্টেন্ট, ব্যবহারকারী, ওয়ালেট ও অন্য অ্যাডমিন সব বদলাতে পারেন। শুধু বিশ্বস্ত কাউকে দিন।</p>
      </div>

      <ErrorNote>{error}</ErrorNote>

      <div>
        <label htmlFor="admin-search" className="block text-sm font-medium text-white mb-1.5">নতুন অ্যাডমিন যোগ করুন</label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
          <input id="admin-search" type="search" autoComplete="off" className={`${INPUT} !pl-9`} value={search}
            onChange={(e) => setSearch(e.target.value)} placeholder="নাম, ইমেইল বা মোবাইল লিখুন" />
        </div>
        <p className="mt-1.5 text-xs text-surface-500">আগে সাইটে তার একটি অ্যাকাউন্ট থাকতে হবে। না থাকলে সাইট থেকে অ্যাকাউন্ট খুলতে বলুন।</p>
        {found && (
          <ul className="mt-3 rounded-xl border border-surface-700 divide-y divide-surface-800">
            {found.length === 0 && <li className="p-4 text-sm text-surface-400">এই নামে কোনো অ্যাকাউন্ট নেই</li>}
            {found.map((user) => (
              <li key={user.user_id} className="flex items-center justify-between gap-3 p-3">
                <Person user={user} />
                {user.is_admin ? <span className="text-xs text-surface-500 flex-shrink-0">আগে থেকেই অ্যাডমিন</span>
                  : user.suspended ? <span className="text-xs text-red-400 flex-shrink-0">স্থগিত</span>
                  : <button type="button" onClick={() => setConfirm(user)} className={`${BTN_MAIN} !py-2 flex-shrink-0`}><UserPlus className="w-4 h-4" />অ্যাডমিন করুন</button>}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h4 className="text-sm font-medium text-white mb-2">এখন যারা অ্যাডমিন</h4>
        {!admins ? !error && <div className="h-14 skeleton rounded-xl" /> : (
          <ul className="space-y-2">
            {admins.map((user) => (
              <li key={user.user_id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-800/60">
                <Person user={user} />
                {user.email === myEmail
                  ? <span className="text-xs text-surface-500 flex-shrink-0">আপনি</span>
                  : <button type="button" onClick={() => setConfirm(user)} className="flex items-center gap-1.5 text-sm text-surface-400 hover:text-red-400 flex-shrink-0"><UserMinus className="w-4 h-4" />সরান</button>}
              </li>
            ))}
          </ul>
        )}
      </div>

      {actions.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-white mb-2">সাম্প্রতিক পরিবর্তন</h4>
          <ul className="divide-y divide-surface-800 text-sm">
            {actions.map((action) => (
              <li key={action.id} className="py-2">
                <span className="text-surface-200 break-words">{actionText(action)}</span>
                {(action.details.reason || action.details.note) && <span className="text-surface-400">: {action.details.reason || action.details.note}</span>}
                <span className="block text-xs text-surface-500 break-all">{accountName(action.actor_email)}, {bnDateTime(action.created_at)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {confirm && (
        <AdminModal title={confirm.is_admin ? 'অ্যাডমিন থেকে সরাবেন?' : 'অ্যাডমিন করবেন?'} onClose={closeConfirm}
          footer={<>
            <button type="button" onClick={closeConfirm} disabled={saving} className={BTN_PLAIN}>বাতিল</button>
            <button type="button" onClick={apply} disabled={saving} className={confirm.is_admin ? BTN_DANGER : BTN_MAIN}>
              {saving ? 'হচ্ছে...' : confirm.is_admin ? 'সরান' : 'অ্যাডমিন করুন'}
            </button>
          </>}>
          <Person user={confirm} />
          <p className="mt-4 text-sm text-surface-300">
            {confirm.is_admin
              ? 'তিনি আর অ্যাডমিন প্যানেলে ঢুকতে পারবেন না। তার সাধারণ অ্যাকাউন্ট থেকে যাবে।'
              : 'তিনি পুরো অ্যাডমিন প্যানেল ব্যবহার করতে পারবেন এবং আপনাকেও অ্যাডমিন থেকে সরাতে পারবেন।'}
          </p>
        </AdminModal>
      )}
    </div>
  );
}

function Person({ user }: { user: AdminUser }) {
  return (
    <span className="flex items-center gap-3 min-w-0">
      <span className="w-9 h-9 rounded-full bg-brand-500/20 flex items-center justify-center flex-shrink-0"><Shield className="w-4 h-4 text-brand-400" /></span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-white truncate">{user.full_name || 'নাম দেওয়া নেই'}</span>
        <span className="block text-xs text-surface-500 break-all">{accountName(user.email, user.phone)}</span>
      </span>
    </span>
  );
}
