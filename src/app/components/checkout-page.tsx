import { useEffect, useMemo, useRef, useState } from 'react';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { handleApiError } from '../../services/api';
import { getCurrentSubscription, getSubscriptionPlans, isSubscriptionActive, selectSubscription } from '../../services/subscription';
import { confirmPayment, createPaymentIntent, upgradeSubscription } from '../../services/payment';
import { submitOnboarding } from '../../services/auth';
import type { BillingFrequency, CurrentSubscription, LocalPrice, PaymentIntentResponse, PlanType, SubscriptionPlan, User } from '../../services/types';
import { COUNTRIES, PLAN_CONTENT, ROLE_OPTIONS, formatCurrency, formatLocalCurrency, formatQueryLimit, getCurrencyForCountry, getMonthlyEquivalent, isPlanType } from './pricing-data';
import { BottomUserMenu } from './bottom-user-menu';
import { useTheme } from './theme-provider';
import { Moon, Sun } from 'lucide-react';
import { useToast } from './toast-provider';

const WEBHOOK_ACTIVATED_MESSAGE = 'Subscription already activated by webhook';
const PAYMENT_SUCCESS_MESSAGE = 'Payment successful. Your subscription is now active.';

const getSelectedPlan = (): { planType: PlanType; billingFrequency: BillingFrequency; explicit: boolean } => {
  const params = new URLSearchParams(window.location.search);
  const planParam = params.get('planType') || params.get('plan');
  const frequencyParam = params.get('billingFrequency') as BillingFrequency | null;
  return {
    planType: isPlanType(planParam) ? planParam : 'Free',
    billingFrequency: frequencyParam === 'quarterly' || frequencyParam === 'yearly' ? frequencyParam : 'monthly',
    explicit: isPlanType(planParam)
  };
};



const getPlanLookupKey = (plan: SubscriptionPlan): PlanType | string => {
  const rawPlanType = String(plan.planType || '');
  if (isPlanType(rawPlanType)) return rawPlanType;
  const rawName = String(plan.name || '').toLowerCase();
  const matchedPlanType = (Object.keys(PLAN_CONTENT) as PlanType[]).find((candidate) => PLAN_CONTENT[candidate].displayName.toLowerCase() === rawName);
  return matchedPlanType ?? rawPlanType;
};

const getInitialCountry = (user: User): string => user.country?.trim() || '';

const getLocalPriceForFrequency = (plan: SubscriptionPlan | undefined, frequency: BillingFrequency): LocalPrice | null => {
  if (plan?.localPricing?.available === false) return null;
  return plan?.localPrices?.[frequency] ?? (frequency === 'monthly' ? plan?.localPrice ?? null : null);
};

const getLocalPriceLabel = (plan: SubscriptionPlan | undefined, frequency: BillingFrequency): string | null => {
  const localPrice = getLocalPriceForFrequency(plan, frequency);
  return localPrice ? formatLocalCurrency(localPrice.amount, localPrice.currency) : null;
};

const isWebhookActivatedMessage = (message: string): boolean => message.toLowerCase().includes(WEBHOOK_ACTIVATED_MESSAGE.toLowerCase());

const isSubscriptionCurrentActive = (subscription: CurrentSubscription): boolean => {
  const status = typeof subscription.status === 'string' ? subscription.status.toLowerCase() : '';
  return subscription.isActive === true || status === 'active' || status === 'past_due';
};

const refreshAndVerifyActiveSubscription = async (): Promise<CurrentSubscription> => {
  const subscription = await getCurrentSubscription();
  if (!isSubscriptionCurrentActive(subscription)) {
    throw new Error('Payment was confirmed, but subscription activation is still pending. Please refresh or contact support if this continues.');
  }
  return subscription;
};

function StripePaymentForm({ intent, onActivated, onboard, error, setError, setSuccess }: { intent: PaymentIntentResponse; onActivated: () => void; onboard: () => Promise<void>; error: string; setError: (message: string) => void; setSuccess: (message: string) => void }) {
  const { toast } = useToast();
  const stripe = useStripe();
  const elements = useElements();
  const [confirming, setConfirming] = useState(false);

  const confirm = async () => {
    if (!stripe || !elements) return;
    setConfirming(true);
    setError('');
    setSuccess('');
    try {
      const result = await stripe.confirmPayment({ elements, redirect: 'if_required' });
      if (result.error) throw new Error(result.error.message || 'Payment confirmation failed');

      try {
        const confirmation = await confirmPayment(intent.paymentIntentId);
        if (confirmation.success === false && !isWebhookActivatedMessage(confirmation.message || '')) {
          const subscription = confirmation.subscription ?? await getCurrentSubscription().catch(() => null);
          if (!subscription || !isSubscriptionCurrentActive(subscription)) {
            throw new Error(confirmation.message || 'Payment confirmation failed');
          }
        }
      } catch (confirmError) {
        const confirmMessage = handleApiError(confirmError);
        if (!isWebhookActivatedMessage(confirmMessage)) {
          const subscription = await getCurrentSubscription().catch(() => null);
          if (!subscription || !isSubscriptionCurrentActive(subscription)) {
            throw confirmError;
          }
        }
      }

      await refreshAndVerifyActiveSubscription();
      await onboard();
      setSuccess(PAYMENT_SUCCESS_MESSAGE);
        const { planType } = getSelectedPlan();
        toast.success('Payment successful! Welcome to the ' + planType + ' plan.');
      window.setTimeout(onActivated, 1000);
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-white/15 dark:bg-white/10">
      <PaymentElement />
      <Button type="button" disabled={!stripe || !elements || confirming} onClick={confirm} className="h-12 w-full rounded-full bg-[#166616] text-white hover:bg-[#0f4d0f]">
        {confirming ? 'Confirming payment...' : 'Confirm payment'}
      </Button>
      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2 mt-2 dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}

// planLocked: the user already has an active plan and only needs to finish onboarding.
export function CheckoutPage({ user, onActivated, planLocked = false }: { user: User; onActivated: () => void; planLocked?: boolean }) {
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const [{ planType, billingFrequency, explicit }] = useState(getSelectedPlan);
  const [country, setCountry] = useState(() => getInitialCountry(user));
  const countryManuallyChanged = useRef(false);
  const [org, setOrg] = useState('');
  const [role, setRole] = useState('');
  const [usage, setUsage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [agreeP, setAgreeP] = useState(false);
  const [agreeT, setAgreeT] = useState(false);
  const [agreeK, setAgreeK] = useState(false);
  const [serverMissingBoxes, setServerMissingBoxes] = useState<string[]>([]);
  const [paymentIntent, setPaymentIntent] = useState<PaymentIntentResponse | null>(null);
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);
  const [apiPlans, setApiPlans] = useState<SubscriptionPlan[]>([]);
  const [hasActiveSub, setHasActiveSub] = useState(false);

  useEffect(() => {
    let mounted = true;
    getCurrentSubscription().then(sub => {
      if (!mounted) return;
      const isActive = sub?.isActive === true || sub?.planType === 'Free';
      if (isActive && isPlanType(sub?.planType)) setHasActiveSub(true);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  // No plan chosen: send the user to pricing rather than assuming Free.
  useEffect(() => {
    if (explicit) return;
    window.history.replaceState(null, '', '/pricing');
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, [explicit]);

  const content = PLAN_CONTENT[planType];
  const isFree = planType === 'Free';
  const effectiveFrequency = isFree ? 'monthly' : billingFrequency;
  const price = content.pricing[effectiveFrequency];
  const selectedApiPlan = useMemo(() => apiPlans.find((plan) => getPlanLookupKey(plan) === planType), [apiPlans, planType]);
  const localPriceLabel = getLocalPriceLabel(selectedApiPlan, effectiveFrequency);
  const canContinue = useMemo(() => Boolean(country && role && usage.trim() && agreeP && agreeT && agreeK), [country, role, usage, agreeP, agreeT, agreeK]);
  const missingRequirements = useMemo(() => {
    const missing: string[] = [];
    if (!country) missing.push('country');
    if (!role) missing.push('role / profession');
    if (!usage.trim()) missing.push('intended usage');
    else if (usage.trim().length < 10) missing.push('intended usage (min 10 chars)');
    if (!agreeP || !agreeT || !agreeK) missing.push('all required acknowledgements');
    return missing;
  }, [country, role, usage, agreeP, agreeT, agreeK]);

  const handleOnboardingSubmit = async () => {
    setServerMissingBoxes([]);
    try {
      await submitOnboarding({
        role,
        organization: org.trim() ? org.trim() : null,
        intendedUsage: usage.trim(),
        acknowledgements: {
          privacyPolicy: agreeP,
          termsOfUse: agreeT,
          knowledgeCentre: agreeK
        }
      });
    } catch (err: any) {
      if (err.missing && Array.isArray(err.missing)) {
        setServerMissingBoxes(err.missing);
      }
      throw err;
    }
  };

  useEffect(() => {
    const savedCountry = getInitialCountry(user);
    if (savedCountry && !countryManuallyChanged.current && country !== savedCountry) {
      setCountry(savedCountry);
    }
  }, [user, country]);

  useEffect(() => {
    const currency = getCurrencyForCountry(country || user.country);
    const loadPlans = async () => {
      try {
        setApiPlans(await getSubscriptionPlans(currency));
      } catch {
        setApiPlans([]);
      }
    };
    void loadPlans();
  }, [country, user.country]);

  const countryOptions = useMemo(() => {
    if (!country || COUNTRIES.includes(country)) return COUNTRIES;
    return [country, ...COUNTRIES];
  }, [country]);

  const startCheckout = async () => {
    if (!canContinue) return;
    
    if (usage.trim().length < 10) {
      // Don't set error state globally, we will show it inline
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const currentSub = await getCurrentSubscription().catch(() => null);
      const isActive = currentSub?.isActive === true || currentSub?.planType === 'Free';
      const isOnboardingOnly = isActive && currentSub?.planType === planType;

      if (isOnboardingOnly) {
        await handleOnboardingSubmit();
        setSuccess('Profile completed successfully.');
          toast.success('Profile completed successfully.');
        window.setTimeout(() => {
          window.location.href = '/';
        }, 1000);
        return;
      }

      if (isActive) {
        if (isFree) {
          throw new Error('To switch to the Free plan, please go to your account settings and cancel your current subscription.');
        }

        const response = await upgradeSubscription(planType, effectiveFrequency);
        if (response.status === 'updated' && !response.clientSecret) {
           await handleOnboardingSubmit();
           setSuccess('Subscription activated immediately.');
             toast.success('Subscription activated using account credit! Welcome to the ' + planType + ' plan.');
           window.setTimeout(onActivated, 1000);
           return;
        } else if (response.status === 'pending_payment' && response.clientSecret && response.publishableKey) {
           setPaymentIntent({
             paymentIntentId: response.paymentIntentId!,
             clientSecret: response.clientSecret,
             publishableKey: response.publishableKey,
             status: 'requires_payment'
           });
           setStripePromise(loadStripe(response.publishableKey, {
             developerTools: { assistant: { enabled: false } },
           }));
           return;
        }
      } else {
        await selectSubscription(planType, effectiveFrequency);
        if (isFree) {
          await handleOnboardingSubmit();
          const check = await isSubscriptionActive();
          if (!check.isActive) throw new Error('Free plan activation is pending. Please try again.');
          onActivated();
          return;
        }
        const intent = await createPaymentIntent();
        
        if (intent.requiresPayment === false || !intent.clientSecret) {
          await handleOnboardingSubmit();
          setSuccess('Subscription activated from your existing Stripe balance.');
            toast.success('Subscription activated using account credit! Welcome to the ' + planType + ' plan.');
          window.setTimeout(onActivated, 1000);
          return;
        }

        setPaymentIntent(intent);
        setStripePromise(loadStripe(intent.publishableKey, {
          developerTools: {
            assistant: {
              enabled: false,
            },
          },
        }));
      }
    } catch (err: any) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  // Render nothing while the effect above redirects, so Free never flashes on screen.
  if (!explicit) return null;

  return <div className="min-h-screen bg-gradient-to-b from-neutral-100 via-neutral-50 to-white px-4 py-8 text-neutral-900 dark:from-[#0f1115] dark:via-[#11141a] dark:to-[#0f1218] dark:text-white md:px-6 lg:px-8 xl:px-10">
    <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.75fr]">
      <div className="space-y-6 rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-white/15 dark:bg-white/5 dark:shadow-none md:p-8">
        <div className="flex items-center justify-between">
          {!planLocked && <button type="button" onClick={() => { window.history.pushState(null, '', '/pricing'); window.dispatchEvent(new PopStateEvent('popstate')); }} className="text-sm text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white">← Back to pricing</button>}
          <button type="button" onClick={toggleTheme} className={`ml-auto rounded-lg p-2 ${theme === 'dark' ? 'text-white hover:bg-[#2d2e2f]' : 'text-neutral-900 hover:bg-neutral-100'}`} title="Toggle theme">
            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>
        </div>
        <h1 className="text-3xl font-semibold">Complete your {isFree || planLocked ? 'onboarding' : 'checkout'}</h1>
        <div className="space-y-5"><h2 className="text-xl font-semibold">Profile & billing details</h2>
          <div className="space-y-2"><Label>Full Name</Label><Input value={user.name || ''} readOnly className="h-12 rounded-xl border-neutral-300 bg-neutral-50 text-neutral-700 dark:border-white/20 dark:bg-white/10 dark:text-white" /></div>
          <div className="space-y-2"><Label>Email</Label><Input value={user.email || ''} readOnly className="h-12 rounded-xl border-neutral-300 bg-neutral-50 text-neutral-700 dark:border-white/20 dark:bg-white/10 dark:text-white" /></div>
          <div className="space-y-2"><Label>Country</Label><select required value={country} onChange={(e) => { countryManuallyChanged.current = true; setCountry(e.target.value); }} className="h-12 w-full rounded-xl border border-neutral-300 bg-white px-3 text-neutral-900 focus:border-[#166616] focus:outline-none dark:border-white/20 dark:bg-[#1f2024] dark:text-white"><option value="" disabled>Select country</option>{countryOptions.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
          <div className="space-y-2"><Label>Organization / Company Name</Label><Input value={org} onChange={(e) => setOrg(e.target.value)} className="h-12 rounded-xl border-neutral-300 bg-white text-neutral-900 dark:border-white/20 dark:bg-white/10 dark:text-white" /></div>
          <div className="space-y-2"><Label>Role / Profession</Label><select required value={role} onChange={(e) => setRole(e.target.value)} className="h-12 w-full rounded-xl border border-neutral-300 bg-white px-3 text-neutral-900 focus:border-[#166616] focus:outline-none dark:border-white/20 dark:bg-[#1f2024] dark:text-white"><option value="" disabled>Select role / profession</option>{ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}</select></div>
          <div className="space-y-2">
            <Label>Intended Usage</Label>
            <Textarea value={usage} onChange={(e) => setUsage(e.target.value)} className="min-h-28 rounded-xl border-neutral-300 bg-white text-neutral-900 dark:border-white/20 dark:bg-white/10 dark:text-white" />
            {usage.trim().length > 0 && usage.trim().length < 10 && (
              <p className="text-xs text-red-600 dark:text-red-400">Please describe your intended usage in at least 10 characters.</p>
            )}
          </div>
        </div>
        <div className="space-y-3"><h3 className="font-semibold">Terms acceptance (required)</h3>
          <div className="space-y-2.5 text-[11px] leading-[1.5] text-neutral-700 dark:text-neutral-200 sm:text-[12px]">
            <label className={`flex items-start gap-2.5 p-2 rounded border ${serverMissingBoxes.includes('privacyPolicy') ? 'border-red-500 bg-red-50 dark:bg-red-900/20' : 'border-transparent'}`}><Checkbox checked={agreeP} onCheckedChange={(v) => { setAgreeP(Boolean(v)); if (v) setServerMissingBoxes(prev => prev.filter(m => m !== 'privacyPolicy')); }} /><span>I've read and agree to the <a className="font-medium text-[#166616] underline" href="https://opentrace.africa/policies/ask-adza-privacy-policy/" target="_blank" rel="noreferrer">Privacy Policy</a>.</span></label>
            <label className={`flex items-start gap-2.5 p-2 rounded border ${serverMissingBoxes.includes('termsOfUse') ? 'border-red-500 bg-red-50 dark:bg-red-900/20' : 'border-transparent'}`}><Checkbox checked={agreeT} onCheckedChange={(v) => { setAgreeT(Boolean(v)); if (v) setServerMissingBoxes(prev => prev.filter(m => m !== 'termsOfUse')); }} /><span>I've read and agree to the <a className="font-medium text-[#166616] underline" href="https://opentrace.africa/policies/ask-adza-terms-of-use/" target="_blank" rel="noreferrer">Terms of Use</a>.</span></label>
            <label className={`flex items-start gap-2.5 p-2 rounded border ${serverMissingBoxes.includes('knowledgeCentre') ? 'border-red-500 bg-red-50 dark:bg-red-900/20' : 'border-transparent'}`}><Checkbox checked={agreeK} onCheckedChange={(v) => { setAgreeK(Boolean(v)); if (v) setServerMissingBoxes(prev => prev.filter(m => m !== 'knowledgeCentre')); }} /><span>I've reviewed the <a className="font-medium text-[#166616] underline" href="https://opentrace.africa/knowledge-center/" target="_blank" rel="noreferrer">Knowledge Centre</a> and understand Ask ADZA outputs include confidence indicators and are not professional advice.</span></label>
          </div>
        </div>
      </div>
        <div className="h-fit space-y-5 rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-white/20 dark:bg-white/10 dark:shadow-none md:sticky md:top-6 md:p-8">
          <h2 className="text-2xl font-semibold">Selected plan summary</h2>
          <p className="font-semibold">{content.displayName}</p>
          <p className="text-4xl font-bold">{!isFree && localPriceLabel ? localPriceLabel : formatCurrency(price)}</p>
          {!isFree && localPriceLabel ? (
            <>
              <p className="text-sm font-medium text-[#166616] dark:text-[#9eff9c]">Estimated local equivalent</p>
              <p className="text-sm capitalize text-neutral-600 dark:text-neutral-200">Actual card charge: {formatCurrency(price)} USD × {effectiveFrequency} billing</p>
            </>
          ) : (
            <p className="text-sm capitalize text-neutral-600 dark:text-neutral-200">Amount charged: {formatCurrency(price)} USD × {effectiveFrequency} billing{isFree ? ' — activates immediately' : ''}</p>
          )}
          {!isFree && effectiveFrequency !== 'monthly' && <p className="text-sm text-neutral-600 dark:text-neutral-200">≈ {formatCurrency(getMonthlyEquivalent(price, effectiveFrequency))}/month charged in USD.</p>}
          <p className="text-sm text-neutral-600 dark:text-neutral-200">{content.description}</p>
          <ul className="space-y-2 text-sm text-neutral-600 dark:text-neutral-200"><li>• {planLocked ? 'Your plan is already active. Finish your profile to start using Ask ADZA.' : `Total due today: ${formatCurrency(price)} USD`}</li>{!isFree && localPriceLabel && <li>• Approx. local display price: {localPriceLabel}</li>}<li>• {formatQueryLimit(content.queriesPerMonth)}</li><li>• Usage credits reset monthly.</li><li>• {isFree ? 'No card or payment intent required.' : 'Renews automatically for the selected billing frequency until canceled.'}</li></ul>
          {error && !paymentIntent && (
            <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2 mt-2 dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-300">
              {error}
            </div>
          )}
          {!paymentIntent && <Button disabled={!canContinue || loading} onClick={startCheckout} className="h-12 w-full rounded-full bg-[#166616] text-white hover:bg-[#0f4d0f] disabled:cursor-not-allowed disabled:opacity-60">{loading ? 'Processing...' : hasActiveSub ? 'Complete Onboarding' : isFree ? 'Activate Free Plan' : 'Continue to card payment'}</Button>}
          {!canContinue && <p className="text-xs text-neutral-500 dark:text-neutral-400">Required before continuing: {missingRequirements.join(', ')}.</p>}
          {!isFree && paymentIntent && stripePromise && <Elements stripe={stripePromise} options={{ clientSecret: paymentIntent.clientSecret }}><StripePaymentForm intent={paymentIntent} onActivated={onActivated} onboard={handleOnboardingSubmit} error={error} setError={setError} setSuccess={setSuccess} /></Elements>}
          {success && <p className="text-sm text-[#166616] dark:text-[#9eff9c]">{success}</p>}
        </div>
    </div>
    <BottomUserMenu user={user} />
  </div>;
}




