import { useState, useEffect, useCallback } from 'react';
import { Ban, Crown, MonitorPlay, MonitorSmartphone, Shield, Users, Wallet } from 'lucide-react';
import {
  accountName, bnDate, bnNumber, listUsers, taka, userStats,
  type AdminUser, type UserFilter, type UserStats,
} from '../../lib/adminUsers';
import { planText } from '../../lib/content';
import { ErrorNote, INPUT, PANEL } from './AdminModal';
import { PageHead, Pager, SearchBox, Stat, STAT_GRID } from './AdminUI';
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

  const cards: { label: string; value?: number; icon: typeof Users; filter: UserFilter }[] = [
    { label: 'মোট ব্যবহারকারী', value: stats?.total, icon: Users, filter: '' },
    { label: 'সাবস্ক্রিপশন চালু', value: stats?.subscribed, icon: Crown, filter: 'subscribed' },
    { label: 'ডিভাইসে এখন চলছে', value: stats?.watching_devices, icon: MonitorPlay, filter: 'watching' },
    { label: 'স্থগিত', value: stats?.suspended, icon: Ban, filter: 'suspended' },
  ];

  return (
    <div className="space-y-6">
      <PageHead title="ব্যবহারকারী" text="প্যাকেজ, ডিভাইস ও ওয়ালেট দেখতে নামের ওপর ক্লিক করুন" />

      <div className={STAT_GRID}>
        {cards.map(({ filter, ...card }) => (
          <Stat key={card.label} {...card} pressed={query.filter === filter} onClick={() => setQuery((q) => ({ ...q, filter, page: 0 }))} />
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchBox label="নাম, ইমেইল বা মোবাইল দিয়ে খুঁজুন" className="flex-1" value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        <select aria-label="ফিল্টার" value={query.filter}
          onChange={(e) => setQuery((q) => ({ ...q, filter: e.target.value as UserFilter, page: 0 }))}
          className={`${INPUT} sm:w-56`}>
          {FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
        </select>
      </div>

      <ErrorNote>{error}</ErrorNote>

      <div className={`${PANEL} overflow-hidden`}>
        <table className="w-full">
          <thead>
            <tr className="border-b border-surface-800 text-left text-sm text-surface-400 [&>th]:px-4 [&>th]:py-3 [&>th]:font-medium sm:[&>th]:px-5">
              <th>ব্যবহারকারী</th>
              <th className="hidden md:table-cell">প্যাকেজ</th>
              <th className="hidden lg:table-cell">ডিভাইস</th>
              <th className="hidden md:table-cell">ওয়ালেট</th>
              <th className="hidden xl:table-cell">যোগ দিয়েছেন</th>
              <th className="text-right">অবস্থা</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-800">
            {loading && users.length === 0 ? (
              [...Array(8)].map((_, i) => (
                <tr key={i}><td colSpan={6} className="px-4 py-3 sm:px-5"><div className="h-10 skeleton" /></td></tr>
              ))
            ) : users.length === 0 ? (
              <tr><td colSpan={6} className="py-14 text-center text-surface-400">{error ? 'তালিকা আনা যায়নি' : 'কোনো ব্যবহারকারী পাওয়া যায়নি'}</td></tr>
            ) : users.map((user) => (
              <tr key={user.user_id} onClick={() => setOpenId(user.user_id)} className="cursor-pointer text-sm transition-colors hover:bg-surface-800/50 [&>td]:px-4 [&>td]:py-3 sm:[&>td]:px-5">
                <td>
                  <button type="button" className="flex items-center gap-3 text-left">
                    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-800">
                      {user.avatar_url
                        ? <img src={user.avatar_url} alt="" className="h-full w-full object-cover" />
                        : <span className="font-bold text-logo">{(user.full_name || user.email || 'U')[0].toUpperCase()}</span>}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-base font-medium leading-snug text-surface-50">
                        {user.full_name || 'নাম দেওয়া নেই'}
                        {user.is_admin && <Shield aria-label="অ্যাডমিন" className="h-4 w-4 flex-shrink-0 text-logo" />}
                      </span>
                      <span className="block break-all text-surface-400">{accountName(user.email, user.phone)}</span>
                      {/* The other columns are hidden on phones */}
                      <span className="mt-0.5 flex flex-wrap gap-x-3 text-surface-300 md:hidden">
                        {user.subscribed && <span className="inline-flex items-center gap-1"><Crown className="h-3.5 w-3.5 text-logo" />{planText(user.plan_name || user.plan_slug || '', true)}</span>}
                        <span className="inline-flex items-center gap-1"><Wallet className="h-3.5 w-3.5 text-logo" />{taka(user.balance)}</span>
                      </span>
                    </span>
                  </button>
                </td>
                <td className="hidden md:table-cell">
                  {user.subscribed ? (
                    <>
                      <span className="flex items-center gap-1.5 text-surface-50"><Crown className="h-4 w-4 text-logo" />{planText(user.plan_name || user.plan_slug || '', true)}</span>
                      <span className="text-surface-400">{bnDate(user.subscription_end)} পর্যন্ত</span>
                    </>
                  ) : <span className="text-surface-400">নেই</span>}
                </td>
                <td className="hidden lg:table-cell">
                  <span className="flex items-center gap-1.5 text-surface-100"><MonitorSmartphone className="h-4 w-4 text-logo" />{bnNumber(user.devices)}টি</span>
                  {user.watching_now > 0 && <span className="text-emerald-300">{bnNumber(user.watching_now)}টিতে এখন চলছে</span>}
                </td>
                <td className="hidden md:table-cell">
                  <span className="flex items-center gap-1.5 text-surface-100"><Wallet className="h-4 w-4 text-logo" />{taka(user.balance)}</span>
                </td>
                <td className="hidden text-surface-300 xl:table-cell">{bnDate(user.created_at)}</td>
                <td className="text-right">
                  <span className={`whitespace-nowrap rounded px-2 py-1 font-medium ${user.suspended ? 'bg-brand-500/20 text-brand-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                    {user.suspended ? 'স্থগিত' : 'সচল'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pager page={query.page + 1} pages={pages} total={`মোট ${bnNumber(total)} জন`} onChange={(page) => setQuery((q) => ({ ...q, page: page - 1 }))} />
      </div>

      {openUser && <UserDetailsModal user={openUser} onClose={close} onChanged={reload} />}
    </div>
  );
}
