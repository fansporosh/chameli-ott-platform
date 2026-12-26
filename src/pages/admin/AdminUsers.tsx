import { useState, useEffect, useCallback } from 'react';
import { Ban, ChevronLeft, ChevronRight, Crown, MonitorPlay, MonitorSmartphone, Search, Shield, Users, Wallet } from 'lucide-react';
import {
  accountName, bnDate, bnNumber, listUsers, taka, userStats,
  type AdminUser, type UserFilter, type UserStats,
} from '../../lib/adminUsers';
import { planText } from '../../lib/content';
import { ErrorNote } from './AdminModal';
import UserDetailsModal from './UserDetailsModal';

const PER_PAGE = 20;

const FILTERS: { value: UserFilter; label: string }[] = [
  { value: '', label: 'সব ব্যবহারকারী' },
  { value: 'subscribed', label: 'সাবস্ক্রিপশন চালু' },
  { value: 'free', label: 'সাবস্ক্রিপশন নেই' },
  { value: 'watching', label: 'এখন দেখছেন' },
  { value: 'suspended', label: 'স্থগিত' },
  { value: 'admins', label: 'অ্যাডমিন' },
];

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState<{ search: string; filter: UserFilter; page: number }>({ search: '', filter: '', page: 0 });
  const [openId, setOpenId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Search after a pause in typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery((q) => q.search === searchText.trim() ? q : { ...q, search: searchText.trim(), page: 0 });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([listUsers(query.search, query.filter, PER_PAGE, query.page * PER_PAGE), userStats()])
      .then(([rows, counts]) => {
        if (cancelled) return;
        setUsers(rows);
        setStats(counts);
        setError(null);
      })
      .catch((err: Error) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [query, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  const close = useCallback(() => setOpenId(null), []);

  const total = users[0]?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const openUser = users.find((u) => u.user_id === openId);

  const cards: { label: string; value?: number; icon: typeof Users; tone: string; filter: UserFilter }[] = [
    { label: 'মোট ব্যবহারকারী', value: stats?.total, icon: Users, tone: 'text-blue-400 bg-blue-500/10 border-blue-500/20', filter: '' },
    { label: 'সাবস্ক্রিপশন চালু', value: stats?.subscribed, icon: Crown, tone: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20', filter: 'subscribed' },
    { label: 'ডিভাইসে এখন চলছে', value: stats?.watching_devices, icon: MonitorPlay, tone: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20', filter: 'watching' },
    { label: 'স্থগিত', value: stats?.suspended, icon: Ban, tone: 'text-red-400 bg-red-500/10 border-red-500/20', filter: 'suspended' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">ব্যবহারকারী ম্যানেজমেন্ট</h2>
        <p className="text-surface-400 text-sm">প্যাকেজ, ডিভাইস ও ওয়ালেট দেখতে নামের ওপর ক্লিক করুন</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {cards.map(({ label, value, icon: Icon, tone, filter }) => (
          <button key={label} type="button" onClick={() => setQuery((q) => ({ ...q, filter, page: 0 }))}
            className={`p-4 rounded-2xl border text-left ${tone}`}>
            <span className="block text-2xl font-bold">{value === undefined ? '…' : bnNumber(value)}</span>
            <span className="text-xs text-surface-400 mt-0.5 flex items-center gap-1.5"><Icon className="w-3.5 h-3.5" />{label}</span>
          </button>
        ))}
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
          <input type="search" aria-label="ব্যবহারকারী খুঁজুন" placeholder="নাম, ইমেইল বা মোবাইল দিয়ে খুঁজুন..." value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm" />
        </div>
        <select aria-label="ফিল্টার" value={query.filter}
          onChange={(e) => setQuery((q) => ({ ...q, filter: e.target.value as UserFilter, page: 0 }))}
          className="px-3 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white text-sm focus:outline-none focus:border-brand-500">
          {FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
        </select>
      </div>

      <ErrorNote>{error}</ErrorNote>

      <div className="bg-surface-900 rounded-2xl border border-surface-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-800 text-left text-xs font-semibold text-surface-400">
                <th className="px-4 py-3">ব্যবহারকারী</th>
                <th className="px-4 py-3 hidden sm:table-cell">প্যাকেজ</th>
                <th className="px-4 py-3 hidden md:table-cell">ডিভাইস</th>
                <th className="px-4 py-3 hidden md:table-cell">ওয়ালেট</th>
                <th className="px-4 py-3 hidden lg:table-cell">যোগ দিয়েছেন</th>
                <th className="px-4 py-3 text-right">অবস্থা</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-800">
              {loading && users.length === 0 ? (
                [...Array(8)].map((_, i) => (
                  <tr key={i}><td colSpan={6} className="px-4 py-3"><div className="h-10 skeleton rounded-xl" /></td></tr>
                ))
              ) : users.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-surface-500">{error ? 'তালিকা আনা যায়নি' : 'কোনো ব্যবহারকারী পাওয়া যায়নি'}</td></tr>
              ) : users.map((user) => (
                <tr key={user.user_id} onClick={() => setOpenId(user.user_id)} className="cursor-pointer hover:bg-surface-800/40 transition-colors">
                  <td className="px-4 py-3">
                    <button type="button" className="flex items-center gap-3 text-left">
                      <span className="w-9 h-9 rounded-full bg-brand-500/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {user.avatar_url
                          ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
                          : <span className="text-sm font-bold text-brand-400">{(user.full_name || user.email || 'U')[0].toUpperCase()}</span>}
                      </span>
                      <span className="min-w-0">
                        <span className="text-sm font-medium text-white flex items-center gap-1.5">
                          {user.full_name || 'নাম দেওয়া নেই'}
                          {user.is_admin && <Shield aria-label="অ্যাডমিন" className="w-3.5 h-3.5 text-brand-400" />}
                        </span>
                        <span className="block text-xs text-surface-500 break-all">{accountName(user.email, user.phone)}</span>
                      </span>
                    </button>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    {user.subscribed ? (
                      <>
                        <span className="flex items-center gap-1.5 text-sm text-yellow-400"><Crown className="w-3.5 h-3.5" />{planText(user.plan_name || user.plan_slug || '', true)}</span>
                        <span className="text-xs text-surface-500">{bnDate(user.subscription_end)} পর্যন্ত</span>
                      </>
                    ) : <span className="text-sm text-surface-500">নেই</span>}
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="flex items-center gap-1.5 text-sm text-surface-300"><MonitorSmartphone className="w-3.5 h-3.5 text-surface-500" />{bnNumber(user.devices)}টি</span>
                    {user.watching_now > 0 && <span className="text-xs text-emerald-400">{bnNumber(user.watching_now)}টিতে এখন চলছে</span>}
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="flex items-center gap-1.5 text-sm text-surface-300"><Wallet className="w-3.5 h-3.5 text-surface-500" />{taka(user.balance)}</span>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell text-sm text-surface-400">{bnDate(user.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    <span className={`text-xs px-2 py-1 rounded-lg font-medium whitespace-nowrap ${user.suspended ? 'bg-red-500/15 text-red-400' : 'bg-emerald-500/15 text-emerald-400'}`}>
                      {user.suspended ? 'স্থগিত' : 'সচল'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-surface-800">
            <span className="text-xs text-surface-500">পৃষ্ঠা {bnNumber(query.page + 1)} / {bnNumber(pages)}, মোট {bnNumber(total)} জন</span>
            <div className="flex gap-2">
              <button type="button" aria-label="আগের পৃষ্ঠা" disabled={query.page === 0}
                onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}
                className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-700 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
              <button type="button" aria-label="পরের পৃষ্ঠা" disabled={query.page + 1 >= pages}
                onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
                className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-700 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>

      {openUser && <UserDetailsModal user={openUser} onClose={close} onChanged={reload} />}
    </div>
  );
}
