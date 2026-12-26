import { useState, useEffect } from 'react';
import { Search, Crown, Clock, Users, Eye, Mail } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface UserRow {
  id: string;
  user_id: string;
  full_name: string | null;
  avatar_url: string | null;
  subscription_status: string;
  subscription_plan: string | null;
  subscription_end: string | null;
}

export default function AdminUsers() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterSub, setFilterSub] = useState('');
  const [total, setTotal] = useState(0);

  useEffect(() => { fetchUsers(); }, [filterSub]);

  const fetchUsers = async () => {
    setLoading(true);
    let q = supabase.from('profiles').select('*', { count: 'exact' });
    if (filterSub === 'active') q = q.eq('subscription_status', 'active');
    if (filterSub === 'inactive') q = q.neq('subscription_status', 'active');
    const { data, count } = await q.order('created_at' as any, { ascending: false }).limit(50);
    setUsers((data as UserRow[]) || []);
    setTotal(count || 0);
    setLoading(false);
  };

  const filtered = users.filter((u) =>
    !search || (u.full_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const subStats = {
    total,
    active: users.filter((u) => u.subscription_status === 'active').length,
    premium: users.filter((u) => u.subscription_plan && u.subscription_plan !== 'free').length,
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">ব্যবহারকারী ম্যানেজমেন্ট</h2>
        <p className="text-surface-400 text-sm">মোট {total} জন ব্যবহারকারী</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'মোট ব্যবহারকারী', value: subStats.total, icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
          { label: 'সক্রিয় সদস্য', value: subStats.active, icon: Crown, color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/20' },
          { label: 'প্রিমিয়াম', value: subStats.premium, icon: Eye, color: 'text-brand-400', bg: 'bg-brand-500/10 border-brand-500/20' },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className={`p-4 rounded-2xl border ${s.bg}`}>
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-surface-500 mt-0.5 flex items-center gap-1">
                <Icon className="w-3 h-3" />{s.label}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
          <input type="text" placeholder="নাম দিয়ে খুঁজুন..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm" />
        </div>
        <select value={filterSub} onChange={(e) => setFilterSub(e.target.value)}
          className="px-3 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white text-sm focus:outline-none focus:border-brand-500">
          <option value="">সব ব্যবহারকারী</option>
          <option value="active">সক্রিয় সাবস্ক্রিপশন</option>
          <option value="inactive">নিষ্ক্রিয়</option>
        </select>
      </div>

      <div className="bg-surface-900 rounded-2xl border border-surface-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-800">
                <th className="text-left text-xs font-semibold text-surface-400 uppercase px-4 py-3">ব্যবহারকারী</th>
                <th className="text-left text-xs font-semibold text-surface-400 uppercase px-4 py-3 hidden sm:table-cell">সাবস্ক্রিপশন</th>
                <th className="text-left text-xs font-semibold text-surface-400 uppercase px-4 py-3 hidden md:table-cell">প্ল্যান</th>
                <th className="text-left text-xs font-semibold text-surface-400 uppercase px-4 py-3 hidden lg:table-cell">মেয়াদ</th>
                <th className="text-right text-xs font-semibold text-surface-400 uppercase px-4 py-3">স্ট্যাটাস</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-800">
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <tr key={i}><td colSpan={5} className="px-4 py-3">
                    <div className="h-10 skeleton rounded-xl" />
                  </td></tr>
                ))
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-surface-500">কোনো ব্যবহারকারী পাওয়া যায়নি</td></tr>
              ) : filtered.map((user) => (
                <tr key={user.id} className="hover:bg-surface-800/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-brand-500/20 flex items-center justify-center flex-shrink-0">
                        {user.avatar_url ? (
                          <img src={user.avatar_url} alt="" className="w-full h-full rounded-full object-cover" />
                        ) : (
                          <span className="text-sm font-bold text-brand-400">
                            {(user.full_name || 'U')[0].toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{user.full_name || 'অজানা ব্যবহারকারী'}</p>
                        <p className="text-xs text-surface-500 flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          {user.user_id?.substring(0, 8)}...
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className={`text-xs px-2 py-0.5 rounded font-medium ${user.subscription_status === 'active' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-surface-800 text-surface-500'}`}>
                      {user.subscription_status === 'active' ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                    </span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <div className="flex items-center gap-1 text-xs text-surface-400">
                      {user.subscription_plan && user.subscription_plan !== 'free' && <Crown className="w-3 h-3 text-yellow-400" />}
                      {user.subscription_plan || 'ফ্রি'}
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <span className="text-xs text-surface-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {user.subscription_end ? new Date(user.subscription_end).toLocaleDateString('bn-BD') : '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className={`w-2 h-2 rounded-full inline-block ${user.subscription_status === 'active' ? 'bg-emerald-400' : 'bg-surface-600'}`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
