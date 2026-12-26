import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle, Clock, Loader2, XCircle } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import SignInPrompt from '../components/SignInPrompt';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { planText } from '../lib/content';
import { paymentMessage, verifyPayment } from '../lib/payments';
import { supabase } from '../lib/supabase';
import type { Payment } from '../types/database';

/** Where EPS sends people back to. Shows what EPS says, not what the address says. */
export default function PaymentPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const { language } = useLanguage();
  const isBangla = language === 'bn';
  const userId = user?.id;
  const [payment, setPayment] = useState<Payment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const check = useCallback(async () => {
    if (!id) return;
    setChecking(true);
    setError(null);
    try {
      const { data } = await supabase.from('payments').select('*').eq('id', id).maybeSingle();
      if (!data) throw new Error('payment_not_found');
      setPayment(data.provider === 'eps' ? await verifyPayment(id) : (data as Payment));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'gateway_error');
    }
    setChecking(false);
  }, [id]);

  useEffect(() => {
    if (userId) check();
  }, [userId, check]);

  if (!authLoading && !user) {
    return (
      <SignInPrompt
        title={isBangla ? 'পেমেন্টের অবস্থা দেখতে সাইন ইন করুন' : 'Sign in to see your payment'}
        text={isBangla ? 'যে অ্যাকাউন্ট থেকে পেমেন্ট করেছেন সেটি ব্যবহার করুন' : 'Use the account you paid from'}
      />
    );
  }

  const retry = (
    <button type="button" onClick={check} className="btn-primary">{isBangla ? 'আবার যাচাই করুন' : 'Check again'}</button>
  );
  const plans = (
    <Link to="/plans" className="btn-primary">{isBangla ? 'আবার চেষ্টা করুন' : 'Try again'}</Link>
  );

  let view;
  if (checking) {
    view = (
      <div role="status" className="text-center text-surface-200">
        <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-brand-500" />
        {isBangla ? 'পেমেন্ট যাচাই করা হচ্ছে' : 'Checking your payment'}
      </div>
    );
  } else if (error || !payment) {
    view = <EmptyState icon={AlertCircle} title={paymentMessage(error || '', isBangla)}>{retry}</EmptyState>;
  } else if (payment.status === 'paid') {
    view = (
      <EmptyState
        icon={CheckCircle}
        title={isBangla ? 'পেমেন্ট সফল হয়েছে' : 'Payment received'}
        text={isBangla
          ? `আপনার ${planText(payment.plan_slug, true)} প্ল্যান চালু আছে`
          : `Your ${planText(payment.plan_slug, false)} plan is active`}
      >
        <Link to="/" className="btn-primary">{isBangla ? 'দেখা শুরু করুন' : 'Start watching'}</Link>
      </EmptyState>
    );
  } else if (payment.status === 'pending') {
    view = (
      <EmptyState
        icon={Clock}
        title={isBangla ? 'পেমেন্ট এখনো সম্পন্ন হয়নি' : 'Payment not completed yet'}
        text={isBangla
          ? 'টাকা কেটে থাকলে একটু পরে আবার যাচাই করুন। দুইবার পেমেন্ট করবেন না।'
          : 'If you were charged, check again shortly. Do not pay twice.'}
      >
        {retry}
      </EmptyState>
    );
  } else if (payment.status === 'review') {
    view = (
      <EmptyState
        icon={AlertCircle}
        title={isBangla ? 'পেমেন্টটি আমরা যাচাই করছি' : 'We are reviewing this payment'}
        text={isBangla ? 'পাওয়া টাকার পরিমাণ প্ল্যানের দামের সাথে মেলেনি' : 'The amount received does not match the plan price'}
      />
    );
  } else {
    view = (
      <EmptyState
        icon={XCircle}
        title={payment.status === 'cancelled'
          ? (isBangla ? 'পেমেন্ট বাতিল করা হয়েছে' : 'Payment cancelled')
          : (isBangla ? 'পেমেন্ট সফল হয়নি' : 'Payment failed')}
        text={isBangla ? 'আপনার প্ল্যান বদলায়নি' : 'Your plan has not changed'}
      >
        {plans}
      </EmptyState>
    );
  }

  return <div className="flex min-h-[80svh] items-center justify-center pt-nav">{view}</div>;
}
