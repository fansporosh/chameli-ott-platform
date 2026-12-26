import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import AuthModal from '../components/AuthModal';
import { PageHeader } from '../components/ListingPage';
import { formatNumber, planText } from '../lib/content';
import type { SubscriptionPlan } from '../types/database';

const FAQ = [
  {
    question: { bn: 'আমি কি যেকোনো সময় বাতিল করতে পারি?', en: 'Can I cancel anytime?' },
    answer: {
      bn: 'বাতিল করার দরকার নেই। নিজে থেকে আবার টাকা কাটা হয় না, মেয়াদ শেষে প্ল্যান বন্ধ হয়ে যায়।',
      en: 'There is nothing to cancel. You are not charged again, and the plan stops when it ends.',
    },
  },
  {
    question: { bn: 'কোন পেমেন্ট মেথড গ্রহণ করা হয়?', en: 'What payment methods are accepted?' },
    answer: {
      bn: 'EPS-এর মাধ্যমে বিকাশ, নগদ, রকেট ও কার্ডে পেমেন্ট করা যায়। ওয়ালেটের ব্যালেন্স দিয়েও প্ল্যান কেনা যায়।',
      en: 'You can pay with bKash, Nagad, Rocket or a card through EPS. You can also use your wallet balance.',
    },
  },
  {
    question: { bn: 'আমি কি প্ল্যান পরিবর্তন করতে পারি?', en: 'Can I switch plans?' },
    answer: {
      bn: 'হ্যাঁ। নতুন প্ল্যান সাথে সাথে চালু হয়, আর আগের প্ল্যানের বাকি দিনগুলো দামের অনুপাতে নতুন প্ল্যানে যোগ হয়।',
      en: 'Yes. The new plan starts at once, and the days left on your old plan are added to it in proportion to the prices.',
    },
  },
  {
    question: { bn: 'কি ফ্রি ট্রায়াল আছে?', en: 'Is there a free trial?' },
    answer: {
      bn: 'বেসিক প্ল্যান বিজ্ঞাপনসহ সম্পূর্ণ ফ্রি। প্রিমিয়াম প্ল্যানে ফ্রি ট্রায়াল নেই।',
      en: 'The Basic plan is free, with ads. Premium plans have no free trial.',
    },
  },
];

export default function PlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');

  const [authOpen, setAuthOpen] = useState(false);

  const navigate = useNavigate();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const isBangla = language === 'bn';

  useEffect(() => {
    const fetchPlans = async () => {
      const { data } = await supabase
        .from('subscription_plans')
        .select('*')
        .order('price_monthly', { ascending: true });
      if (data) setPlans(data as SubscriptionPlan[]);
      setLoading(false);
    };
    fetchPlans();
  }, []);

  const handleSelect = (plan: SubscriptionPlan) => {
    if (!user) {
      setAuthOpen(true);
    } else if (plan.price_monthly > 0) {
      navigate(`/checkout/${plan.slug}?billing=${billing === 'yearly' && plan.price_yearly ? 'yearly' : 'monthly'}`);
    } else {
      navigate('/');
    }
  };

  // The saving comes from the plans' own prices, so it stays true when they change
  const yearlySaving = Math.floor(Math.max(0, ...plans
    .filter((plan) => plan.price_monthly > 0 && plan.price_yearly)
    .map((plan) => (1 - plan.price_yearly! / (plan.price_monthly * 12)) * 100)));

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 pb-16 pt-24 sm:px-6 lg:px-8">
      <PageHeader title={t('plans.title')} intro={t('plans.subtitle')} />

      <div role="group" aria-label={isBangla ? 'মেয়াদ' : 'Billing period'} className="mb-8 flex flex-wrap gap-2">
        {(['monthly', 'yearly'] as const).map((period) => (
          <button
            key={period}
            type="button"
            aria-pressed={billing === period}
            onClick={() => setBilling(period)}
            className={`chip !text-base ${billing === period ? 'chip-active' : ''}`}
          >
            {t(`plans.${period}`)}
            {period === 'yearly' && yearlySaving > 0 && (
              <span className={`ml-2 ${billing === 'yearly' ? 'text-emerald-800' : 'text-emerald-300'}`}>
                {isBangla ? `${formatNumber(yearlySaving, true)}% পর্যন্ত সাশ্রয়` : `Save up to ${yearlySaving}%`}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {loading && [...Array(3)].map((_, i) => <div key={i} className="skeleton h-64 lg:h-[28rem]" />)}
        {plans.map((plan) => {
          const popular = plan.is_popular;
          const price = billing === 'monthly' ? plan.price_monthly : plan.price_yearly || plan.price_monthly;
          const perYear = billing === 'yearly' && !!plan.price_yearly;

          return (
            <section
              key={plan.id}
              className={`grid gap-6 rounded-lg p-6 sm:grid-cols-2 sm:p-8 lg:flex lg:flex-col ${
                popular ? 'bg-surface-50 text-surface-950' : 'bg-surface-900 text-surface-50'
              }`}
            >
              <div className="flex flex-col lg:min-h-[13.5rem]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className="text-2xl font-bold">{planText(plan.name, isBangla)}</h2>
                  {popular && (
                    <span className="rounded bg-surface-950 px-2 py-0.5 text-sm font-semibold text-surface-50">{t('plans.mostPopular')}</span>
                  )}
                </div>
                {plan.description && (
                  <p className={popular ? 'text-surface-700' : 'text-surface-300'}>{planText(plan.description, isBangla)}</p>
                )}
                <p className="mb-6 mt-4">
                  <span className="text-5xl font-extrabold" style={{ fontStretch: '85%' }}>
                    {price > 0 ? `৳${formatNumber(price, isBangla)}` : t('plans.free')}
                  </span>
                  {price > 0 && (
                    <span className={`ml-2 ${popular ? 'text-surface-700' : 'text-surface-300'}`}>
                      {perYear ? (isBangla ? 'প্রতি বছর' : 'per year') : (isBangla ? 'প্রতি মাস' : 'per month')}
                    </span>
                  )}
                </p>
                <button type="button" onClick={() => handleSelect(plan)} className={`mt-auto w-full ${popular ? 'btn-primary' : 'btn-secondary'}`}>
                  {price > 0 ? t('button.subscribe') : t('button.getStarted')}
                </button>
              </div>

              <ul className="space-y-3">
                {Array.isArray(plan.features) && plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3">
                    <Check className={`mt-0.5 h-5 w-5 flex-shrink-0 ${popular ? 'text-emerald-700' : 'text-emerald-400'}`} />
                    <span>{planText(feature, isBangla)}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <section className="mt-16">
        <h2 className="section-title mb-5">{isBangla ? 'সচরাচর জিজ্ঞাসা' : 'Frequently asked questions'}</h2>
        <dl className="grid gap-x-12 gap-y-7 md:grid-cols-2">
          {FAQ.map(({ question, answer }) => (
            <div key={question.en}>
              <dt className="mb-1 text-lg font-semibold text-surface-50">{question[language]}</dt>
              <dd className="max-w-[60ch] leading-relaxed text-surface-300">{answer[language]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
