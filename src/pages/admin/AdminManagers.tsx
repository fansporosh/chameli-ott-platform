import { useState, useEffect, useCallback } from 'react';
import { Shield, UserMinus, UserPlus } from 'lucide-react';
import { useAdmin } from '../../hooks/useAdmin';
import {
  accountName, bnDateTime, listUsers, recentActions, setAdmin, taka,
  type AdminAction, type AdminUser,
} from '../../lib/adminUsers';
import AdminModal, { BTN_DANGER, BTN_MAIN, BTN_PLAIN, ErrorNote, LABEL } from './AdminModal';
import { SearchBox } from './AdminUI';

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
        <h2 className="text-xl font-bold text-surface-50">অ্যাডমিন</h2>
        <p className="mt-1 text-surface-300">অ্যাডমিনরা কন্টেন্ট, ব্যবহারকারী, ওয়ালেট ও অন্য অ্যাডমিন সব বদলাতে পারেন। শুধু বিশ্বস্ত কাউকে দিন।</p>
      </div>

      <ErrorNote>{error}</ErrorNote>

      <div>
        <label htmlFor="admin-search" className={LABEL}>নতুন অ্যাডমিন যোগ করুন</label>
        <SearchBox id="admin-search" label="নাম, ইমেইল বা মোবাইল লিখুন" autoComplete="off" value={search} onChange={(e) => setSearch(e.target.value)} />
        <p className="mt-1.5 text-sm text-surface-400">আগে সাইটে তার একটি অ্যাকাউন্ট থাকতে হবে। না থাকলে সাইট থেকে অ্যাকাউন্ট খুলতে বলুন।</p>
        {found && (
          <ul className="mt-3 divide-y divide-surface-700/60 rounded-lg bg-surface-800/60">
            {found.length === 0 && <li className="p-4 text-sm text-surface-400">এই নামে কোনো অ্যাকাউন্ট নেই</li>}
            {found.map((user) => (
              <li key={user.user_id} className="flex items-center justify-between gap-3 p-3">
                <Person user={user} />
                {user.is_admin ? <span className="flex-shrink-0 text-sm text-surface-400">আগে থেকেই অ্যাডমিন</span>
                  : user.suspended ? <span className="flex-shrink-0 text-sm text-brand-300">স্থগিত</span>
                  : <button type="button" onClick={() => setConfirm(user)} className={`${BTN_MAIN} !py-2 flex-shrink-0`}><UserPlus className="w-4 h-4" />অ্যাডমিন করুন</button>}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h4 className="mb-2 text-lg font-semibold text-surface-50">এখন যারা অ্যাডমিন</h4>
        {!admins ? !error && <div className="h-14 skeleton" /> : (
          <ul className="divide-y divide-surface-700/60 rounded-lg bg-surface-800/60">
            {admins.map((user) => (
              <li key={user.user_id} className="flex items-center justify-between gap-3 p-3">
                <Person user={user} />
                {user.email === myEmail
                  ? <span className="flex-shrink-0 text-sm text-surface-400">আপনি</span>
                  : <button type="button" onClick={() => setConfirm(user)} className="flex flex-shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-surface-200 hover:bg-surface-700"><UserMinus className="h-4 w-4 text-brand-400" />সরান</button>}
              </li>
            ))}
          </ul>
        )}
      </div>

      {actions.length > 0 && (
        <div>
          <h4 className="mb-2 text-lg font-semibold text-surface-50">সাম্প্রতিক পরিবর্তন</h4>
          <ul className="divide-y divide-surface-800 text-sm">
            {actions.map((action) => (
              <li key={action.id} className="py-2.5">
                <span className="text-surface-200 break-words">{actionText(action)}</span>
                {(action.details.reason || action.details.note) && <span className="text-surface-400">: {action.details.reason || action.details.note}</span>}
                <span className="block text-sm text-surface-400 break-all">{accountName(action.actor_email)}, {bnDateTime(action.created_at)}</span>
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
          <p className="mt-4 text-surface-200">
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
      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-surface-800"><Shield className="h-4 w-4 text-logo" /></span>
      <span className="min-w-0">
        <span className="block truncate font-medium text-surface-50">{user.full_name || 'নাম দেওয়া নেই'}</span>
        <span className="block text-sm text-surface-400 break-all">{accountName(user.email, user.phone)}</span>
      </span>
    </span>
  );
}
