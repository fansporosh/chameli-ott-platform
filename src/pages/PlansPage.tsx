import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Crown, Zap, Tv } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import AuthModal from '../components/AuthModal';
import type { SubscriptionPlan } from '../types/database';
import type { LucideIcon } from 'lucide-react';

const planIcons: Record<string, LucideIcon> = {
  basic: Tv,
  premium: Zap,
  'premium-plus': Crown,
};

const planColors: Record<string, string> = {
  basic: 'from-surface-700 to-surface-600',
  premium: 'from-brand-600 to-brand-500',
  'premium-plus': 'from-emerald-600 to-teal-500',
};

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

  const formatPrice = (price: number) => {
    if (price === 0) return t('plans.free');
    return `৳${price}`;
  };

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            {t('plans.title')}
          </h1>
          <p className="text-lg text-surface-400 max-w-2xl mx-auto">
            {t('plans.subtitle')}
          </p>
        </div>

        {/* Billing Toggle */}
        <div className="flex items-center justify-center gap-4 mb-12">
          <button
            onClick={() => setBilling('monthly')}
            className={`px-6 py-2 rounded-lg font-medium transition-colors ${
              billing === 'monthly'
                ? 'bg-brand-500 text-white'
                : 'bg-surface-800 text-surface-300 hover:bg-surface-700'
            }`}
          >
            {t('plans.monthly')}
          </button>
          <button
            onClick={() => setBilling('yearly')}
            className={`px-6 py-2 rounded-lg font-medium transition-colors ${
              billing === 'yearly'
                ? 'bg-brand-500 text-white'
                : 'bg-surface-800 text-surface-300 hover:bg-surface-700'
            }`}
          >
            {t('plans.yearly')}
            <span className="ml-2 text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">
              {t('plans.save')}
            </span>
          </button>
        </div>

        {/* Plans Grid */}
        {loading ? (
          <div className="grid md:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-96 skeleton rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {plans.map((plan) => {
              const Icon = planIcons[plan.slug] || Tv;
              const colors = planColors[plan.slug] || 'from-surface-700 to-surface-600';
              const price = billing === 'monthly' ? plan.price_monthly : plan.price_yearly || plan.price_monthly;

              return (
                <div
                  key={plan.id}
                  className={`relative rounded-2xl overflow-hidden ${
                    plan.is_popular ? 'ring-2 ring-brand-500' : ''
                  }`}
                >
                  {plan.is_popular && (
                    <div className="absolute top-0 left-0 right-0 bg-brand-500 text-white text-center text-xs font-bold py-1.5">
                      {t('plans.mostPopular')}
                    </div>
                  )}

                  <div
                    className={`p-6 h-full bg-gradient-to-b ${colors} ${
                      plan.is_popular ? 'pt-10' : ''
                    }`}
                  >
                    {/* Header */}
                    <div className="mb-6">
                      <div className="flex items-center gap-3 mb-3">
                        <Icon className="w-8 h-8 text-white" />
                        <h3 className="text-2xl font-bold text-white">{plan.name}</h3>
                      </div>
                      <p className="text-white/70 text-sm">{plan.description}</p>
                    </div>

                    {/* Price */}
                    <div className="mb-8">
                      <span className="text-4xl font-bold text-white">{formatPrice(price)}</span>
                      {price > 0 && (
                        <span className="text-white/70">
                          /{billing === 'monthly'
                            ? (isBangla ? 'মাস' : 'mo')
                            : (isBangla ? 'বছর' : 'yr')}
                        </span>
                      )}
                    </div>

                    {/* Features */}
                    <div className="space-y-3 mb-8">
                      {Array.isArray(plan.features) && plan.features.map((feature, idx) => (
                        <div key={idx} className="flex items-center gap-3 text-white/90">
                          <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </div>
                          <span className="text-sm">{feature}</span>
                        </div>
                      ))}
                    </div>

                    {/* CTA */}
                    <button
                      onClick={() => handleSelect(plan)}
                      className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
                        plan.is_popular
                          ? 'bg-white text-gray-900 hover:bg-gray-100'
                          : 'bg-white/20 text-white hover:bg-white/30'
                      }`}
                    >
                      {price > 0 ? t('button.subscribe') : t('button.getStarted')}
                    </button>
                    {noticePlan === plan.id && (
                      <p role="status" className="mt-3 text-sm text-center text-white">
                        {isBangla
                          ? 'অনলাইন পেমেন্ট এখনো চালু হয়নি। আপনার কাছ থেকে কোনো টাকা নেওয়া হয়নি।'
                          : 'Online payment is not open yet. You have not been charged.'}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* FAQ */}
        <div className="mt-16 max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-white mb-8 text-center">
            {isBangla ? 'সচরাচর জিজ্ঞাসা' : 'Frequently Asked Questions'}
          </h2>

          <div className="space-y-4">
            <div className="p-6 glass rounded-xl">
              <h3 className="font-semibold text-white mb-2">
                {isBangla ? 'আমি কি যেকোনো সময় বাতিল করতে পারি?' : 'Can I cancel anytime?'}
              </h3>
              <p className="text-surface-400">
                {isBangla
                  ? 'হ্যাঁ, আপনি আপনার প্রোফাইল সেটিংস থেকে যেকোনো সময় আপনার সাবস্ক্রিপশন বাতিল করতে পারেন। আপনি বিলিং পিরিয়ড শেষ না হওয়া পর্যন্ত অ্যাক্সেস পাবেন।'
                  : "Yes, you can cancel your subscription anytime from your profile settings. You'll continue to have access until the end of your billing period."}
              </p>
            </div>

            <div className="p-6 glass rounded-xl">
              <h3 className="font-semibold text-white mb-2">
                {isBangla ? 'কোন পেমেন্ট মেথড গ্রহণ করা হয়?' : 'What payment methods are accepted?'}
              </h3>
              <p className="text-surface-400">
                {isBangla
                  ? 'আমরা সকল প্রধান ক্রেডিট কার্ড, বিকাশ, নগদ এবং বার্ষিক সাবস্ক্রিপশনের জন্য ব্যাংক ট্রান্সফার গ্রহণ করি।'
                  : 'We accept all major credit cards, bKash, Nagad, and bank transfers for yearly subscriptions.'}
              </p>
            </div>

            <div className="p-6 glass rounded-xl">
              <h3 className="font-semibold text-white mb-2">
                {isBangla ? 'আমি কি প্ল্যান পরিবর্তন করতে পারি?' : 'Can I switch plans?'}
              </h3>
              <p className="text-surface-400">
                {isBangla
                  ? 'অবশ্যই! আপনি যেকোনো সময় আপনার প্ল্যান আপগ্রেড বা ডাউনগ্রেড করতে পারেন। পরিবর্তন অবিলম্বে কার্যকর হবে।'
                  : 'Absolutely! You can upgrade or downgrade your plan at any time. Changes take effect immediately.'}
              </p>
            </div>

            <div className="p-6 glass rounded-xl">
              <h3 className="font-semibold text-white mb-2">
                {isBangla ? 'কি ফ্রি ট্রায়াল আছে?' : 'Is there a free trial?'}
              </h3>
              <p className="text-surface-400">
                {isBangla
                  ? 'বেসিক প্ল্যান বিজ্ঞাপন-সমর্থিত কন্টেন্ট সহ সম্পূর্ণ ফ্রি। প্রিমিয়াম প্ল্যানে ৭ দিনের ফ্রি ট্রায়াল আছে।'
                  : 'Basic plan is completely free with ad-supported content. Premium plans come with a 7-day free trial.'}
              </p>
            </div>
          </div>
        </div>
      </div>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
