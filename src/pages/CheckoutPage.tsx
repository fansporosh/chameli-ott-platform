import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CreditCard, Loader2, Wallet } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import SignInPrompt from '../components/SignInPrompt';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { formatNumber, planText } from '../lib/content';
import { finishPendingPayments, paymentMessage, payWithWallet, startEpsPayment, type Billing } from '../lib/payments';
import { supabase } from '../lib/supabase';
import type { SubscriptionPlan } from '../types/database';

type Method = 'eps' | 'wallet';

export default function CheckoutPage() {
  const { plan: slug } = useParams<{ plan: string }>();
  const [params] = useSearchParams();
  const billing: Billing = params.get('billing') === 'yearly' ? 'yearly' : 'monthly';
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { language } = useLanguage();
  const isBangla = language === 'bn';
  const userId = user?.id;

  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [epsOpen, setEpsOpen] = useState(false);
  const [balance, setBalance] = useState(0);
  const [phone, setPhone] = useState('');
  const [method, setMethod] = useState<Method>('eps');
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(crypto.randomUUID());

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    const load = async () => {
      // An earlier payment may have gone through without its owner coming back.
      if (await finishPendingPayments(userId)) {
        if (!cancelled) navigate('/profile', { replace: true });
        return;
      }
      const [planRow, eps, wallet, profile] = await Promise.all([
        supabase.from('subscription_plans').select('*').eq('slug', slug).maybeSingle(),
        supabase.rpc('eps_available'),
        supabase.from('wallets').select('balance').eq('user_id', userId).maybeSingle(),
        supabase.from('profiles').select('phone').eq('user_id', userId).maybeSingle(),
      ]);
      if (cancelled) return;
      setPlan(planRow.data as SubscriptionPlan | null);
      setEpsOpen(eps.data === true);
      setMethod(eps.data === true ? 'eps' : 'wallet');
      setBalance(Number(wallet.data?.balance ?? 0));
      setPhone(profile.data?.phone ?? '');
      setLoading(false);
    };

    load();
    return () => { cancelled = true; };
  }, [userId, slug, navigate]);

  if (!authLoading && !user) {
    return (
      <SignInPrompt
        title={isBangla ? 'প্ল্যান কিনতে সাইন ইন করুন' : 'Sign in to buy a plan'}
        text={isBangla ? 'প্ল্যানটি আপনার অ্যাকাউন্টে যোগ হবে' : 'The plan is added to your account'}
      />
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  const price = Number((billing === 'yearly' ? plan?.price_yearly : plan?.price_monthly) ?? 0);

  if (!plan || price <= 0) {
    return (
      <div className="flex min-h-[80svh] items-center justify-center pt-nav">
        <EmptyState icon={CreditCard} title={paymentMessage('plan_not_for_sale', isBangla)}>
          <Link to="/plans" className="btn-primary">{isBangla ? 'সব প্ল্যান দেখুন' : 'See all plans'}</Link>
        </EmptyState>
      </div>
    );
  }

  const money = (value: number) => `৳${formatNumber(value, isBangla)}`;
  const walletEnough = balance >= price;
  const canPay = method === 'eps' ? epsOpen : walletEnough;

  const handlePay = async (e: FormEvent) => {
    e.preventDefault();
    setPaying(true);
    setError(null);
    try {
      if (method === 'eps') {
        window.location.assign(await startEpsPayment(plan.slug, billing, phone));
        return; // Keep the button busy until the browser leaves.
      }
      const payment = await payWithWallet(plan.slug, billing, requestId.current);
      navigate(`/payment/${payment.id}`, { replace: true });
    } catch (err) {
      setError(paymentMessage(err instanceof Error ? err.message : '', isBangla));
      setPaying(false);
    }
  };

  const options = [
    {
      key: 'eps' as const,
      icon: CreditCard,
      label: isBangla ? 'বিকাশ, নগদ, রকেট বা কার্ড' : 'bKash, Nagad, Rocket or card',
      note: epsOpen
        ? (isBangla ? 'EPS-এর নিরাপদ পেজে পেমেন্ট হবে' : 'You pay on the secure EPS page')
        : paymentMessage('eps_unavailable', isBangla),
      disabled: !epsOpen,
    },
    {
      key: 'wallet' as const,
      icon: Wallet,
      label: isBangla ? 'ওয়ালেট ব্যালেন্স' : 'Wallet balance',
      note: walletEnough
        ? (isBangla ? `আছে ${money(balance)}` : `${money(balance)} available`)
        : (isBangla ? `আছে ${money(balance)}, যথেষ্ট নয়` : `${money(balance)} available, not enough`),
      disabled: !walletEnough,
    },
  ];

  return (
    <div className="mx-auto min-h-screen max-w-xl px-4 pb-16 pt-24 sm:px-6">
      <h1 className="page-title mb-6">{isBangla ? 'পেমেন্ট' : 'Checkout'}</h1>

      <div className="mb-8 flex items-baseline justify-between gap-4 rounded-lg bg-surface-900 p-5">
        <div>
          <p className="text-lg font-semibold text-surface-50">{planText(plan.name, isBangla)}</p>
          <p className="text-surface-300">
            {billing === 'yearly' ? (isBangla ? '১ বছর' : '1 year') : (isBangla ? '১ মাস' : '1 month')}
          </p>
        </div>
        <p className="text-3xl font-extrabold text-surface-50">{money(price)}</p>
      </div>

      <form onSubmit={handlePay} className="space-y-6">
        <fieldset className="space-y-3">
          <legend className="field-label">{isBangla ? 'কীভাবে পেমেন্ট করবেন' : 'How would you like to pay?'}</legend>
          {options.map(({ key, icon: Icon, label, note, disabled }) => (
            <label
              key={key}
              className={`flex items-center gap-4 rounded-lg border p-4 ${
                method === key && !disabled ? 'border-surface-50 bg-surface-900' : 'border-surface-700'
              } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
            >
              <input
                type="radio"
                name="method"
                className="h-4 w-4 accent-brand-500"
                checked={method === key && !disabled}
                disabled={disabled}
                onChange={() => setMethod(key)}
              />
              <Icon className="h-6 w-6 flex-shrink-0 text-surface-300" />
              <span>
                <span className="block font-semibold text-surface-50">{label}</span>
                <span className="block text-sm text-surface-300">{note}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {method === 'eps' && epsOpen && (
          <div>
            <label htmlFor="checkout-phone" className="field-label">{isBangla ? 'মোবাইল নম্বর' : 'Mobile number'}</label>
            <input
              id="checkout-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01712345678"
              className="field"
            />
          </div>
        )}

        {error && <p role="alert" className="text-red-300">{error}</p>}

        <button type="submit" disabled={paying || !canPay} className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50">
          {paying && <Loader2 className="h-5 w-5 animate-spin" />}
          {isBangla ? `${money(price)} পেমেন্ট করুন` : `Pay ${money(price)}`}
        </button>
        <p className="text-sm text-surface-300">
          {isBangla
            ? 'মেয়াদ শেষে নিজে থেকে আবার টাকা কাটা হবে না।'
            : 'You will not be charged again when the plan ends.'}
        </p>
      </form>
    </div>
  );
}
