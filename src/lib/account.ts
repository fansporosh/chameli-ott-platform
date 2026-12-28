import { supabase } from './supabase';

/** Shown when an admin has suspended the account. */
export function suspendedText(isBangla: boolean): string {
  return isBangla
    ? 'আপনার অ্যাকাউন্ট সাময়িকভাবে স্থগিত করা হয়েছে। সাহায্যের জন্য সাপোর্টে যোগাযোগ করুন।'
    : 'Your account has been suspended. Please contact support for help.';
}

/**
 * Signs out here after the session or account is already gone on the server.
 * auth-js then reports an error and keeps the local copy; the refused refresh
 * makes it drop that too.
 */
export async function dropLocalSession(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) await supabase.auth.refreshSession();
}
