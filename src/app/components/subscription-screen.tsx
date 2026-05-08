import { useEffect, useMemo, useState } from 'react';
import { CardElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { CheckCircle2, CreditCard, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { Button } from './ui/button';
import { handleApiError } from '../../services/api';
import { createPaymentIntent, confirmPayment } from '../../services/payment';
import { getSubscriptionPlans, isSubscriptionActive, selectSubscription } from '../../services/subscription';
import type { SubscriptionPlan } from '../../services/types';

const VALID_PLAN_TYPES = ['Government', 'NGOs', 'Agribusinesses', 'Farmers', 'Integrated'] as const;
type ValidPlanType = (typeof VALID_PLAN_TYPES)[number];
type CheckoutStep = 1 | 2 | 3;

const PLAN_NAME_MAPPING: Record<string, ValidPlanType> = {
  'Government & Public Institutions': 'Government',
  'Foundations, NGOs & Development Partners': 'NGOs',
  'Development Partners & Foundations': 'NGOs',
  'Agribusinesses & Financial Institutions': 'Agribusinesses',
  'Private Sector Actors': 'Agribusinesses',
  'Farmers, Cooperatives & Communities': 'Farmers',
  'Integrated Account': 'Integrated',
  'Entrepreneurs & Ecosystem Builders': 'Agribusinesses',
};

const resolvePlanType = (plan: SubscriptionPlan): ValidPlanType | null => {
  if (VALID_PLAN_TYPES.includes(plan.planType as ValidPlanType)) return plan.planType as ValidPlanType;
  if (VALID_PLAN_TYPES.includes(plan.id as ValidPlanType)) return plan.id as ValidPlanType;
  if (PLAN_NAME_MAPPING[plan.name]) return PLAN_NAME_MAPPING[plan.name];

  const planName = plan.name.toLowerCase();
  if (planName.includes('integrated')) return 'Integrated';
  if (planName.includes('government')) return 'Government';
  if (planName.includes('ngo') || planName.includes('foundation') || planName.includes('development')) return 'NGOs';
  if (planName.includes('agribusiness') || planName.includes('financial') || planName.includes('private sector')) return 'Agribusinesses';
  if (planName.includes('farmer') || planName.includes('cooperative') || planName.includes('communities')) return 'Farmers';

  return null;
};

function PaymentForm({ clientSecret, paymentIntentId, onSuccess, onFailure }: any) {
  const stripe = useStripe();
  const elements = useElements();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) {
      onFailure('Payment engine loading. Please wait a moment and try again.');
      return;
    }

    setIsSubmitting(true);
    try {
      const card = elements.getElement(CardElement);
      if (!card) throw new Error('Card details are required.');

      const result = await stripe.confirmCardPayment(clientSecret, { payment_method: { card } });
      if (result.error) throw new Error(result.error.message);

      await confirmPayment(paymentIntentId);
      await onSuccess();
    } catch (error) {
      onFailure(handleApiError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1e1f20] p-4">
        <CardElement />
      </div>
      <Button type="submit" disabled={!stripe || isSubmitting} className="w-full bg-[#166616] text-white hover:bg-[#115411]">
        {isSubmitting ? 'Processing payment...' : 'Pay & Activate'}
      </Button>
    </form>
  );
}

export function SubscriptionScreen({ onActivated }: { onActivated: () => void }) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [paymentIntentId, setPaymentIntentId] = useState('');
  const [publishableKey, setPublishableKey] = useState('');
  const [currentStep, setCurrentStep] = useState<CheckoutStep>(1);
  const [loading, setLoading] = useState(true);
  const [creatingIntent, setCreatingIntent] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    (async () => {
      try {
        setPlans(await getSubscriptionPlans());
      } catch (err) {
        setError(handleApiError(err));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const stripePromise = useMemo(() => (publishableKey ? loadStripe(publishableKey) : null), [publishableKey]);
  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId) || null;

  const stepClassName = (stepNumber: CheckoutStep) => {
    if (currentStep === stepNumber) return 'bg-[#166616]/15 text-[#166616] border border-[#166616]/40';
    if (currentStep > stepNumber) return 'bg-[#166616]/10 text-[#166616] border border-[#166616]/25';
    return 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-300 border border-transparent';
  };

  const goToPaymentStep = async () => {
    if (!selectedPlan) {
      setError('Please select a plan before continuing.');
      return;
    }

    const planType = resolvePlanType(selectedPlan);
    if (!planType) {
      setError('Unable to identify this subscription plan. Please try again.');
      return;
    }

    setCreatingIntent(true);
    setError('');
    setStatusMessage('');

    try {
      await selectSubscription(planType);
      const intent = await createPaymentIntent();
      setClientSecret(intent.clientSecret);
      setPaymentIntentId(intent.paymentIntentId);
      setPublishableKey(intent.publishableKey);
      setCurrentStep(2);
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setCreatingIntent(false);
    }
  };

  const goBackToPlans = () => {
    setCurrentStep(1);
    setError('');
    setStatusMessage('');
  };

  const handleSuccess = async () => {
    setError('');
    setStatusMessage('Payment received. We are confirming your subscription.');
    const status = await isSubscriptionActive();
    setCurrentStep(3);

    if (status.isActive) {
      setStatusMessage('Payment successful. Your subscription is now active.');
    }
  };

  const continueToAskAdza = async () => {
    setError('');
    const status = await isSubscriptionActive();
    if (status.isActive) {
      onActivated();
      return;
    }
    setStatusMessage('Payment received. We are confirming your subscription. Please try again in a moment.');
  };

  return (
    <div className="min-h-screen flex bg-white dark:bg-[#131314] text-neutral-900 dark:text-white">
      <aside className="hidden md:flex w-64 border-r border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/70 dark:bg-[#171819]/60 shadow-[inset_-1px_0_0_rgba(0,0,0,0.02)] p-5 items-start gap-3">
        <LayoutDashboard className="w-4 h-4 mt-1" />
        <div>
          <p className="font-medium">Ask ADZA</p>
          <p className="text-xs text-neutral-500">Subscription required to unlock chat.</p>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8">
        <div className="max-w-4xl mx-auto rounded-3xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white/95 dark:bg-[#171819] p-6 md:p-8 space-y-6 shadow-md shadow-black/5 dark:shadow-black/20">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl md:text-3xl font-semibold">Choose your Ask ADZA plan</h1>
            <p className="text-sm md:text-base text-neutral-600 dark:text-neutral-300">Select a plan to unlock agricultural intelligence.</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 md:gap-3 text-sm">
            <span className={`px-3 py-1.5 rounded-full ${stepClassName(1)}`}>1. Select Plan</span>
            <span className={`px-3 py-1.5 rounded-full ${stepClassName(2)}`}>2. Payment Details</span>
            <span className={`px-3 py-1.5 rounded-full ${stepClassName(3)}`}>3. Confirmation</span>
          </div>

          {loading && <p>Loading plans...</p>}

          {!loading && currentStep === 1 && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {plans.map((plan) => {
                  const isSelected = selectedPlanId === plan.id;
                  const isIntegrated = plan.name.toLowerCase().includes('integrated');

                  return (
                    <button
                      key={plan.id}
                      onClick={() => {
                        setSelectedPlanId(plan.id);
                        setError('');
                      }}
                      className={`text-left rounded-2xl p-5 transition-all relative border ${
                        isSelected
                          ? 'border-[#166616] bg-[#166616]/10 shadow-sm shadow-[#166616]/10'
                          : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1e1f20] hover:border-neutral-300 dark:hover:border-neutral-600'
                      } ${isIntegrated ? 'ring-1 ring-[#166616]/30' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-semibold text-base md:text-lg">{plan.name}</p>
                        {isSelected && <span className="text-xs bg-[#166616] text-white px-2.5 py-1 rounded-full">Selected</span>}
                      </div>
                      <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-300">{plan.price ? `$${plan.price}/${plan.interval || 'month'}` : 'Price unavailable'}</p>
                      <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
                        {isIntegrated ? 'Most complete access across Ask ADZA workflows.' : 'Unlock plan-specific agricultural intelligence and tools.'}
                      </p>
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-stretch md:justify-end">
                <Button onClick={goToPaymentStep} disabled={!selectedPlanId || creatingIntent} className="w-full md:w-auto bg-[#166616] text-white hover:bg-[#115411]">
                  {creatingIntent ? 'Preparing payment...' : 'Continue'}
                </Button>
              </div>
            </>
          )}

          {!loading && currentStep === 2 && selectedPlan && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#1e1f20] p-4">
                <p className="text-xs uppercase tracking-wide text-neutral-500">Selected Plan</p>
                <p className="mt-1 font-semibold">{selectedPlan.name}</p>
                <p className="text-sm text-neutral-600 dark:text-neutral-300">
                  {selectedPlan.price ? `$${selectedPlan.price}/${selectedPlan.interval || 'month'}` : 'Price unavailable'}
                </p>
              </div>

              {clientSecret && stripePromise && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <CreditCard className="w-4 h-4" />
                    Enter payment details.
                  </div>
                  <Elements stripe={stripePromise}>
                    <PaymentForm clientSecret={clientSecret} paymentIntentId={paymentIntentId} onSuccess={handleSuccess} onFailure={setError} />
                  </Elements>
                  <div className="flex items-center gap-2 text-xs text-neutral-500">
                    <ShieldCheck className="w-3 h-3" />
                    Powered by Stripe
                  </div>
                </div>
              )}

              <div className="flex justify-start">
                <Button type="button" variant="outline" onClick={goBackToPlans}>
                  Back
                </Button>
              </div>
            </div>
          )}

          {!loading && currentStep === 3 && selectedPlan && (
            <div className="rounded-2xl border border-[#166616]/30 bg-[#166616]/10 p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#166616]">
                <CheckCircle2 className="w-5 h-5" />
                <p className="font-semibold">Payment successful. Your subscription is now active.</p>
              </div>
              <p className="text-sm text-neutral-700 dark:text-neutral-200">Plan: <span className="font-medium">{selectedPlan.name}</span></p>
              <Button onClick={continueToAskAdza} className="bg-[#166616] text-white hover:bg-[#115411]">
                Continue to Ask ADZA
              </Button>
            </div>
          )}

          {error && currentStep === 2 && <p className="text-sm text-red-600">{error}</p>}
          {statusMessage && (currentStep === 3 || currentStep === 2) && <p className="text-sm text-[#166616]">{statusMessage}</p>}
        </div>
      </main>
    </div>
  );
}
