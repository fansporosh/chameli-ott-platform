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
      bn: 'হ্যাঁ, আপনি আপনার প্রোফাইল সেটিংস থেকে যেকোনো সময় আপনার সাবস্ক্রিপশন বাতিল করতে পারেন। আপনি বিলিং পিরিয়ড শেষ না হওয়া পর্যন্ত অ্যাক্সেস পাবেন।',
      en: "Yes, you can cancel your subscription anytime from your profile settings. You'll continue to have access until the end of your billing period.",
    },
  },
  {
    question: { bn: 'কোন পেমেন্ট মেথড গ্রহণ করা হয়?', en: 'What payment methods are accepted?' },
    answer: {
      bn: 'আমরা সকল প্রধান ক্রেডিট কার্ড, বিকাশ, নগদ এবং বার্ষিক সাবস্ক্রিপশনের জন্য ব্যাংক ট্রান্সফার গ্রহণ করি।',
      en: 'We accept all major credit cards, bKash, Nagad, and bank transfers for yearly subscriptions.',
    },
  },
  {
    question: { bn: 'আমি কি প্ল্যান পরিবর্তন করতে পারি?', en: 'Can I switch plans?' },
    answer: {
      bn: 'অবশ্যই! আপনি যেকোনো সময় আপনার প্ল্যান আপগ্রেড বা ডাউনগ্রেড করতে পারেন। পরিবর্তন অবিলম্বে কার্যকর হবে।',
      en: 'Absolutely! You can upgrade or downgrade your plan at any time. Changes take effect immediately.',
    },
  },
  {
    question: { bn: 'কি ফ্রি ট্রায়াল আছে?', en: 'Is there a free trial?' },
    answer: {
      bn: 'বেসিক প্ল্যান বিজ্ঞাপন-সমর্থিত কন্টেন্ট সহ সম্পূর্ণ ফ্রি। প্রিমিয়াম প্ল্যানে ৭ দিনের ফ্রি ট্রায়াল আছে।',
      en: 'Basic plan is completely free with ad-supported content. Premium plans come with a 7-day free trial.',
    },
  },
];

export default function PlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');

  const [authOpen, setAuthOpen] = useState(false);
  const [noticePlan, setNoticePlan] = useState<string | null>(null);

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
      // TODO: start checkout here once a payment provider is connected.
      setNoticePlan(plan.id);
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
                {noticePlan === plan.id && (
                  <p role="status" className={`mt-3 text-sm ${popular ? 'text-surface-700' : 'text-surface-300'}`}>
                    {isBangla
                      ? 'অনলাইন পেমেন্ট এখনো চালু হয়নি। আপনার কাছ থেকে কোনো টাকা নেওয়া হয়নি।'
                      : 'Online payment is not open yet. You have not been charged.'}
                  </p>
                )}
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
