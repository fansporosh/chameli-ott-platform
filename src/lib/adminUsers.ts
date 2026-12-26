import { supabase } from './supabase';

export interface AdminUser {
  user_id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string | null;
  last_sign_in_at: string | null;
  plan_slug: string | null;
  plan_name: string | null;
  subscribed: boolean;
  subscription_end: string | null;
  balance: number;
  /** Seen in the last 30 days */
  devices: number;
  /** Devices playing something right now */
  watching_now: number;
  suspended: boolean;
  suspended_reason: string | null;
  suspended_at: string | null;
  is_admin: boolean;
  /** Users matching the search and filter, on all pages */
  total: number;
}

export type UserFilter = '' | 'subscribed' | 'free' | 'watching' | 'suspended' | 'admins';

export interface UserStats { total: number; subscribed: number; watching_devices: number; suspended: number }

export interface UserDevice { label: string | null; last_seen: string; last_watched: string | null; watching: boolean }

export interface WalletTransaction {
  id: number;
  amount: number;
  balance_after: number;
  kind: 'admin_credit' | 'admin_debit' | 'topup' | 'purchase' | 'refund';
  note: string | null;
  created_at: string;
  created_by: string | null;
}

export interface UserDetails { devices: UserDevice[]; transactions: WalletTransaction[] }

export interface AdminAction {
  id: number;
  action: string;
  actor_email: string | null;
  target_email: string | null;
  details: { amount?: number; balance?: number; reason?: string; note?: string };
  created_at: string;
}

const ERRORS: Record<string, string> = {
  admin_only: 'এই কাজের অনুমতি নেই। অ্যাডমিন হিসেবে আবার লগইন করুন।',
  user_not_found: 'ব্যবহারকারীকে পাওয়া যায়নি।',
  user_suspended: 'স্থগিত ব্যবহারকারীকে অ্যাডমিন করা যায় না। আগে স্থগিতাদেশ তুলে নিন।',
  cannot_remove_self: 'নিজেকে অ্যাডমিন থেকে সরানো যায় না। অন্য কোনো অ্যাডমিন এটি করতে পারবেন।',
  cannot_suspend_admin: 'অ্যাডমিনকে স্থগিত করা যায় না। আগে অ্যাডমিন থেকে সরান।',
  invalid_amount: 'টাকার পরিমাণ ঠিক নয়। একবারে সর্বোচ্চ ১,০০,০০০ টাকা।',
  note_required: 'টাকা কাটলে কারণ লিখতে হবে।',
  insufficient_balance: 'ওয়ালেটে এত টাকা নেই।',
};

async function call<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args);
  if (error) {
    // PostgREST's code for a function that is not in the database
    if (error.code === 'PGRST202') throw new Error('ডাটাবেজে মাইগ্রেশন ০১৪ চালানো হয়নি।');
    throw new Error(ERRORS[error.message] ?? `কাজটি করা যায়নি: ${error.message}`);
  }
  return data as T;
}

export const listUsers = (search: string, filter: UserFilter, limit: number, offset = 0) =>
  call<AdminUser[]>('admin_list_users', { p_search: search, p_filter: filter, p_limit: limit, p_offset: offset });
export const userStats = () => call<UserStats>('admin_user_stats');
export const userDetails = (userId: string) => call<UserDetails>('admin_user_details', { p_user_id: userId });
export const recentActions = (limit: number) => call<AdminAction[]>('admin_recent_actions', { p_limit: limit });
export const setAdmin = (userId: string, admin: boolean) =>
  call<void>('admin_set_admin', { p_user_id: userId, p_admin: admin });
export const setSuspended = (userId: string, suspended: boolean, reason?: string) =>
  call<void>('admin_set_suspended', { p_user_id: userId, p_suspended: suspended, p_reason: reason ?? null });
/** Resolves with the new balance. Repeating a requestId does not pay again. */
export const adjustWallet = (userId: string, amount: number, note: string, requestId: string) =>
  call<number>('admin_adjust_wallet', { p_user_id: userId, p_amount: amount, p_note: note, p_request_id: requestId });

/** Phone sign-ups get a made-up address, so show the number instead. */
export function accountName(email: string | null, phone?: string | null): string {
  if (email?.endsWith('@chameli.user')) return phone || email.split('@')[0];
  return email || phone || '—';
}

export const bnNumber = (n: number) => n.toLocaleString('bn-BD');
export const taka = (n: number) => `৳${n.toLocaleString('bn-BD', { minimumFractionDigits: n % 1 ? 2 : 0 })}`;
export const bnDate = (date: string | null) =>
  date ? new Date(date).toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
export const bnDateTime = (date: string) =>
  new Date(date).toLocaleString('bn-BD', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
