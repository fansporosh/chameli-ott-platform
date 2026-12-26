import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Payment } from '../types/database';

export type Billing = 'monthly' | 'yearly';

const MESSAGES: Record<string, { bn: string; en: string }> = {
  bad_phone: { bn: 'সঠিক মোবাইল নম্বর দিন, যেমন 01712345678।', en: 'Enter a valid mobile number, such as 01712345678.' },
  suspended: { bn: 'আপনার অ্যাকাউন্ট স্থগিত আছে, তাই পেমেন্ট করা যাবে না।', en: 'Your account is suspended, so you cannot make a payment.' },
  eps_unavailable: { bn: 'অনলাইন পেমেন্ট এখন চালু নেই।', en: 'Online payment is not open right now.' },
  too_many_attempts: { bn: 'অনেকবার চেষ্টা করা হয়েছে। এক ঘণ্টা পরে আবার চেষ্টা করুন।', en: 'Too many attempts. Try again in an hour.' },
  plan_not_for_sale: { bn: 'এই প্ল্যানটি এখন কেনা যাচ্ছে না।', en: 'This plan cannot be bought right now.' },
  insufficient_balance: { bn: 'ওয়ালেটে যথেষ্ট ব্যালেন্স নেই।', en: 'Your wallet balance is too low.' },
  not_signed_in: { bn: 'আবার সাইন ইন করুন।', en: 'Sign in again.' },
  payment_not_found: { bn: 'পেমেন্টটি পাওয়া যায়নি।', en: 'This payment was not found.' },
  gateway_mode_changed: { bn: 'পেমেন্ট গেটওয়ের সেটিং বদলেছে, তাই এই পেমেন্ট যাচাই করা যাচ্ছে না।', en: 'The payment gateway settings changed, so this payment cannot be checked.' },
};

const GENERIC = {
  bn: 'পেমেন্ট গেটওয়ের সাথে যোগাযোগ করা যায়নি। একটু পরে আবার চেষ্টা করুন।',
  en: 'The payment gateway could not be reached. Try again shortly.',
};

export function paymentMessage(code: string, isBangla: boolean): string {
  return (MESSAGES[code] || GENERIC)[isBangla ? 'bn' : 'en'];
}

/** Runs an Edge Function and throws an Error whose message is one of the codes above. */
async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let code = 'gateway_error';
    if (error instanceof FunctionsHttpError) {
      code = await error.context.json().then((b: { error?: string }) => b.error || code).catch(() => code);
    }
    throw new Error(code);
  }
  return data as T;
}

/** Starts an EPS payment. Send the browser to the returned address. */
export async function startEpsPayment(plan: string, billing: Billing, phone: string): Promise<string> {
  const { redirect_url } = await invoke<{ redirect_url: string }>('eps-checkout', { plan, billing, phone });
  return redirect_url;
}

/** Asks EPS what happened to a payment and returns its current record. */
export function verifyPayment(paymentId: string): Promise<Payment> {
  return invoke<Payment>('eps-verify', { payment_id: paymentId });
}

/** requestId must stay the same when one purchase is retried, so it is charged once. */
export async function payWithWallet(plan: string, billing: Billing, requestId: string): Promise<Payment> {
  const { data, error } = await supabase.rpc('pay_plan_with_wallet', {
    p_plan: plan,
    p_billing: billing,
    p_request_id: requestId,
  });
  if (error) throw new Error(error.message);
  return data as Payment;
}

/**
 * Finishes recent payments whose owner closed the browser before returning from
 * EPS. Resolves to true if one of them turned out to be paid.
 */
export async function finishPendingPayments(userId: string): Promise<boolean> {
  const since = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
  const { data } = await supabase
    .from('payments')
    .select('id')
    .eq('user_id', userId)
    .eq('provider', 'eps')
    .eq('status', 'pending')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(3);
  const results = await Promise.allSettled((data || []).map(({ id }) => verifyPayment(id)));
  return results.some((r) => r.status === 'fulfilled' && r.value.status === 'paid');
}
