import { useEffect, useMemo, useState } from 'react';
import { Check, Mail, Moon, Sun } from 'lucide-react';
import { Button } from './ui/button';
import type { SubscriptionPlan, User } from '../../services/types';
import { getSubscriptionPlans } from '../../services/subscription';
import { handleApiError } from '../../services/api';
import { BottomUserMenu } from './bottom-user-menu';
import { useTheme } from './theme-provider';
import {
  BILLING_FREQUENCIES,
  BillingFrequency,
  ENTERPRISE_CONTENT,
  PLAN_CONTENT,
  PLAN_ORDER,
  PlanType,
  formatCurrency,
  formatLocalCurrency,
  formatQueryLimit,
  getMonthlyEquivalent,
  getCurrencyForCountry,
  isPlanType,
} from './pricing-data';


const getPlanLookupKey = (plan: SubscriptionPlan): PlanType | string => {
  const rawPlanType = String(plan.planType || '');
  if (isPlanType(rawPlanType)) return rawPlanType;
  const rawName = String(plan.name || '').toLowerCase();
  const matchedPlanType = PLAN_ORDER.find((planType) => PLAN_CONTENT[planType].displayName.toLowerCase() === rawName);
  return matchedPlanType ?? rawPlanType;
};

const getApiPrice = (apiPlan: SubscriptionPlan | undefined, frequency: BillingFrequency) => {
  const apiPrice = apiPlan?.pricing?.[frequency] ?? apiPlan?.prices?.[frequency];
  return typeof apiPrice === 'number' && Number.isFinite(apiPrice) ? apiPrice : undefined;
};

const getLocalPriceLabel = (apiPlan: SubscriptionPlan | undefined, frequency: BillingFrequency) => {
  if (apiPlan?.localPricing?.available === false) return null;
  const localPrice = apiPlan?.localPrices?.[frequency] ?? (frequency === 'monthly' ? apiPlan?.localPrice : null);
  return localPrice ? formatLocalCurrency(localPrice.amount, localPrice.currency) : null;
};

const getLocalMonthlyEquivalentLabel = (apiPlan: SubscriptionPlan | undefined, frequency: BillingFrequency) => {
  if (apiPlan?.localPricing?.available === false) return null;
  const localPrice = apiPlan?.localEquivalentMonthlyPrices?.[frequency];
  return localPrice ? formatLocalCurrency(localPrice.amount, localPrice.currency) : null;
};

export function PricingPage({ user }: { user: User }) {
  const { theme, toggleTheme } = useTheme();
  const [billingFrequency, setBillingFrequency] = useState<BillingFrequency>('monthly');
  const [apiPlans, setApiPlans] = useState<SubscriptionPlan[]>([]);
  const [plansError, setPlansError] = useState('');

  useEffect(() => {
    const loadPlans = async () => {
      try {
        setPlansError('');
        setApiPlans(await getSubscriptionPlans(getCurrencyForCountry(user.country)));
      } catch (err) {
        setPlansError(handleApiError(err));
      }
    };
    void loadPlans();
  }, [user.country]);

  const planLookup = useMemo(() => {
    const map = new Map<string, SubscriptionPlan>();
    apiPlans.forEach((plan) => map.set(getPlanLookupKey(plan), plan));
    return map;
  }, [apiPlans]);

  const goCheckout = (planType: PlanType) => {
    const frequency = planType === 'Free' ? 'monthly' : billingFrequency;
    window.location.href = `/checkout?planType=${encodeURIComponent(planType)}&billingFrequency=${frequency}`;
  };

  return <div className="min-h-screen bg-gradient-to-b from-neutral-100 via-neutral-50 to-white px-4 py-8 text-neutral-900 dark:from-[#0f1115] dark:via-[#11141a] dark:to-[#0f1218] dark:text-white md:px-6 lg:px-8 xl:px-10">
    <div className="mx-auto max-w-[1280px]">
      <div className="mb-8 rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-white/5 dark:shadow-none md:p-8">
        <div className="mb-4 flex justify-end">
          <button type="button" onClick={toggleTheme} className={`rounded-lg p-2 ${theme === 'dark' ? 'text-white hover:bg-[#2d2e2f]' : 'text-neutral-900 hover:bg-neutral-100'}`} title="Toggle theme">
            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>
        </div>
        <h1 className="text-3xl font-semibold md:text-5xl">Choose your Ask ADZA plan</h1>
        <p className="mt-3 max-w-4xl text-neutral-600 dark:text-neutral-200">Pick the stakeholder lens and billing rhythm that fits your work. Prices are charged in USD; local currency equivalents are approximate display estimates when available. Usage credits reset every month, even when you choose quarterly or yearly billing.</p>
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#166616]/20 bg-[#f4fbf4] p-3 dark:border-[#9eff9c]/20 dark:bg-[#123018]/50 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#166616] dark:text-[#9eff9c]">Billing frequency</p>
            <p className="text-xs text-neutral-600 dark:text-neutral-300">Quarterly includes a 10% discount. Yearly gives 12 months for the price of 10.</p>
          </div>
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-white p-1 dark:bg-white/10">
            {BILLING_FREQUENCIES.map((option) => <button key={option.value} type="button" onClick={() => setBillingFrequency(option.value)} className={`rounded-xl px-3 py-2 text-sm font-medium transition ${billingFrequency === option.value ? 'bg-[#166616] text-white shadow-sm' : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-white/10'}`}>
              <span className="block">{option.label}</span>
              <span className="block text-[10px] opacity-80">{option.note}</span>
            </button>)}
          </div>
        </div>
        {plansError && <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">Live plans could not be loaded ({plansError}). Showing documented Ask ADZA pricing.</p>}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {PLAN_ORDER.map((planType) => {
          const content = PLAN_CONTENT[planType];
          const apiPlan = planLookup.get(planType);
          const price = planType === 'Free' ? 0 : getApiPrice(apiPlan, billingFrequency) ?? content.pricing[billingFrequency];
          const monthlyEquivalent = getMonthlyEquivalent(price, billingFrequency);
          const localPriceLabel = getLocalPriceLabel(apiPlan, billingFrequency);
          const localMonthlyEquivalentLabel = getLocalMonthlyEquivalentLabel(apiPlan, billingFrequency);
          const queryLimit = apiPlan?.queriesPerMonth ?? apiPlan?.queryLimit ?? content.queriesPerMonth;
          const isFree = planType === 'Free';
          const validPlanType = isPlanType(planType) ? planType : 'Free';
          return <article key={planType} className={`rounded-3xl border p-6 shadow-sm dark:shadow-2xl md:p-7 ${isFree ? 'border-[#166616]/30 bg-gradient-to-b from-[#eef8ee] to-white dark:from-[#1a2b1f] dark:to-[#12171a]' : 'border-neutral-200 bg-white dark:border-white/15 dark:bg-white/5'}`}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-2xl font-semibold">{content.displayName}</p>
              {billingFrequency !== 'monthly' && !isFree && <span className="rounded-full bg-[#166616]/10 px-3 py-1 text-xs font-semibold text-[#166616] dark:bg-[#9eff9c]/10 dark:text-[#9eff9c]">{billingFrequency === 'quarterly' ? '10% off' : '10 for 12'}</span>}
            </div>
            <p className="mt-2 text-4xl font-bold">{!isFree && localPriceLabel ? localPriceLabel : formatCurrency(price)}</p>
            {!isFree && localPriceLabel ? (
              <>
                <p className="text-sm font-medium text-[#166616] dark:text-[#9eff9c]">Approx. local price · per {billingFrequency === 'monthly' ? 'month' : `${billingFrequency.replace('ly', '')} billing period`}</p>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-300">{formatCurrency(price)} USD charged at checkout</p>
              </>
            ) : (
              <p className="text-sm text-neutral-500 dark:text-neutral-300">{isFree ? 'Activates immediately' : `USD charge · per ${billingFrequency.replace('ly', '')} billing period`}</p>
            )}
            {!isFree && billingFrequency !== 'monthly' && <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">≈ {formatCurrency(monthlyEquivalent)}/month charged in USD{localMonthlyEquivalentLabel ? ` · approx. ${localMonthlyEquivalentLabel}/month` : ''}. Usage credits still reset monthly.</p>}
            <p className="mt-4 text-sm text-neutral-700 dark:text-neutral-200">{content.description}</p>
            <p className="mt-4 text-sm"><span className="font-semibold">Target User: </span><span className="text-neutral-600 dark:text-neutral-300">{content.target}</span></p>
            <div className="mt-5 rounded-2xl bg-neutral-50 p-3 text-sm dark:bg-white/10">
              <p className="font-semibold">Monthly usage credits</p>
              <p className="text-neutral-600 dark:text-neutral-300">{formatQueryLimit(queryLimit)}</p>
            </div>
            <div className="mt-5">
              <p className="font-semibold">Unlocked</p>
              <ul className="mt-2 space-y-2 text-sm text-neutral-700 dark:text-neutral-200">{content.unlocked.map((item) => <li key={item} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#166616] dark:text-[#9eff9c]" />{item}</li>)}</ul>
            </div>
            <div className="mt-5">
              <p className="font-semibold">Locked / Upgrade Prompt</p>
              <ul className="mt-2 space-y-2 text-sm text-neutral-600 dark:text-neutral-300">{content.locked.map((item) => <li key={item}>• {item}</li>)}</ul>
            </div>
            <Button onClick={() => goCheckout(validPlanType)} className="mt-6 h-12 w-full rounded-[15px] bg-[#166616] text-white hover:bg-[#0f4d0f]">Select Plan</Button>
          </article>;
        })}

        <article className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-white/15 dark:bg-white/5 dark:shadow-2xl md:p-7">
          <p className="text-2xl font-semibold">{ENTERPRISE_CONTENT.name}</p>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{ENTERPRISE_CONTENT.subtitle}</p>
          <p className="mt-2 text-4xl font-bold">{ENTERPRISE_CONTENT.price}</p>
          <p className="mt-4 text-sm text-neutral-700 dark:text-neutral-200">{ENTERPRISE_CONTENT.description}</p>
          <p className="mt-4 text-sm"><span className="font-semibold">Best for: </span><span className="text-neutral-600 dark:text-neutral-300">{ENTERPRISE_CONTENT.target}</span></p>
          <ul className="mt-5 space-y-2 text-sm text-neutral-700 dark:text-neutral-200">{ENTERPRISE_CONTENT.unlocked.map((item) => <li key={item} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#166616] dark:text-[#9eff9c]" />{item}</li>)}</ul>
          <div className="mt-6 space-y-2">
            <Button asChild className="h-12 w-full rounded-[15px] bg-[#166616] text-white hover:bg-[#0f4d0f]"><a href="mailto:contact@opentrace.africa"><Mail className="mr-2 h-4 w-4" />Talk to Our Partnerships Team</a></Button>
            <Button asChild variant="outline" className="h-12 w-full rounded-[15px] border-neutral-300 bg-transparent text-neutral-700 transition-all duration-300 hover:bg-neutral-100 dark:border-white/30 dark:text-neutral-200 dark:hover:bg-white/10"><a href="https://www.askadza.com/enterprise">Learn More</a></Button>
          </div>
        </article>
      </div>
    </div>
    <BottomUserMenu user={user} />
  </div>;
}
