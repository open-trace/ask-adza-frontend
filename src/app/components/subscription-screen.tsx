import { useEffect, useMemo, useState } from 'react';
import { CardElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { Button } from './ui/button';
import { handleApiError } from '../../services/api';
import { createPaymentIntent, confirmPayment } from '../../services/payment';
import { getSubscriptionPlans, isSubscriptionActive, selectSubscription } from '../../services/subscription';
import type { SubscriptionPlan } from '../../services/types';

type PaymentState = 'idle' | 'processing' | 'success' | 'failure';

const VALID_PLAN_TYPES = ['Government', 'NGOs', 'Agribusinesses', 'Farmers', 'Integrated'] as const;

const PLAN_NAME_TO_TYPE: Record<string, (typeof VALID_PLAN_TYPES)[number]> = {
  'Government & Public Institutions': 'Government',
  'Foundations, NGOs & Development Partners': 'NGOs',
  'Agribusinesses & Financial Institutions': 'Agribusinesses',
  'Farmers, Cooperatives & Communities': 'Farmers',
  'Integrated Account': 'Integrated',
};

const isValidPlanType = (value: string): value is (typeof VALID_PLAN_TYPES)[number] =>
  VALID_PLAN_TYPES.includes(value as (typeof VALID_PLAN_TYPES)[number]);

const getPlanType = (plan: SubscriptionPlan): (typeof VALID_PLAN_TYPES)[number] | null => {
  if (isValidPlanType(plan.planType)) return plan.planType;
  if (isValidPlanType(plan.id)) return plan.id;
  return PLAN_NAME_TO_TYPE[plan.name] ?? null;
};

function PaymentForm({
  clientSecret,
  paymentIntentId,
  onSuccess,
  onFailure,
}: {
  clientSecret: string;
  paymentIntentId: string;
  onSuccess: (message: string) => Promise<void>;
  onFailure: (message: string) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) {
      onFailure('Payment engine is still loading. Please wait a moment.');
      return;
    }

    setIsSubmitting(true);
    onFailure('');

    try {
      const card = elements.getElement(CardElement);
      if (!card) throw new Error('Card details are missing. Please enter your card details.');

      const result = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card,
        },
      });

      if (result.error) {
        throw new Error(result.error.message || 'Payment was not completed.');
      }

      await confirmPayment(paymentIntentId);
      await onSuccess('Payment successful. Activating your subscription...');
    } catch (error) {
      onFailure(handleApiError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl border border-neutral-200 p-4 bg-white">
        <CardElement
          options={{
            style: {
              base: {
                color: '#171717',
                fontSize: '16px',
                '::placeholder': { color: '#a3a3a3' },
              },
              invalid: { color: '#dc2626' },
            },
          }}
        />
      </div>
      <Button type="submit" disabled={!stripe || isSubmitting} className="bg-[#166616] text-white w-full">
        {isSubmitting ? 'Processing Payment...' : 'Pay & Activate Subscription'}
      </Button>
    </form>
  );
}

export function SubscriptionScreen({ onActivated }: { onActivated: () => void }) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [paymentIntentId, setPaymentIntentId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [publishableKey, setPublishableKey] = useState('');
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [creatingIntent, setCreatingIntent] = useState(false);
  const [paymentState, setPaymentState] = useState<PaymentState>('idle');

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

  const startCheckout = async () => {
    if (!selectedPlanId) return;
    const selectedPlan = plans.find((plan) => plan.id === selectedPlanId);
    if (!selectedPlan) {
      setError('Please choose a subscription plan before continuing.');
      return;
    }
    const planType = getPlanType(selectedPlan);
    if (!planType) {
      setError('Unable to identify this subscription plan. Please try again.');
      return;
    }
    setError('');
    setStatusMessage('');
    setCreatingIntent(true);
    try {
      await selectSubscription(planType);
      const intent = await createPaymentIntent();
      setPaymentIntentId(intent.paymentIntentId);
      setClientSecret(intent.clientSecret);
      setPublishableKey(intent.publishableKey);
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setCreatingIntent(false);
    }
  };

  const stripePromise = useMemo(() => (publishableKey ? loadStripe(publishableKey) : null), [publishableKey]);

  const handlePaymentSuccess = async (message: string) => {
    setPaymentState('processing');
    setStatusMessage(message);
    const status = await isSubscriptionActive();
    if (status.isActive) {
      setPaymentState('success');
      setStatusMessage('Subscription activated successfully. Redirecting to chat...');
      onActivated();
      return;
    }

    setPaymentState('failure');
    setError('Payment succeeded, but your subscription is still pending. Please refresh in a few seconds.');
  };

  const handlePaymentFailure = (message: string) => {
    if (message) setError(message);
    setPaymentState('failure');
  };

  const formatPlanPrice = (plan: SubscriptionPlan) => {
    if (typeof plan.price !== 'number' || !Number.isFinite(plan.price)) return 'Price unavailable';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: plan.currency || 'USD',
      maximumFractionDigits: 2,
    }).format(plan.price);
  };

  return <div className="min-h-screen bg-white flex items-center justify-center p-6"><div className="w-full max-w-2xl rounded-2xl border border-neutral-200 p-6 space-y-5"><h2 className="text-2xl text-neutral-900">Choose a subscription to continue</h2>{loading ? <p className="text-neutral-600">Loading plans...</p> : <div className="grid gap-3">{plans.map((p) => <button key={p.id} onClick={() => setSelectedPlanId(p.id)} className={`text-left border rounded-xl p-4 ${selectedPlanId === p.id ? 'border-[#166616] bg-[#166616]/10 ring-1 ring-[#166616]/40' : 'border-neutral-200 bg-white'}`}><p className="font-medium text-neutral-900">{p.name}</p><p className="text-sm text-neutral-600">{formatPlanPrice(p)}</p>{p.description ? <p className="text-xs text-neutral-500 mt-1">{p.description}</p> : null}</button>)}</div>}
      {statusMessage && <p className="text-sm text-[#166616]">{statusMessage}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!clientSecret ? (
        <Button disabled={!selectedPlanId || creatingIntent} className="bg-[#166616] text-white" onClick={startCheckout}>
          {creatingIntent ? 'Preparing Payment...' : 'Continue to Payment'}
        </Button>
      ) : stripePromise ? (
        <div className="space-y-3 rounded-xl border border-neutral-200 p-4 bg-neutral-50">
          <p className="text-sm text-neutral-600">Enter your payment details to activate subscription access.</p>
          <Elements stripe={stripePromise}>
            <PaymentForm
              clientSecret={clientSecret}
              paymentIntentId={paymentIntentId}
              onSuccess={handlePaymentSuccess}
              onFailure={handlePaymentFailure}
            />
          </Elements>
          {paymentState === 'success' && <p className="text-sm text-[#166616]">Payment successful.</p>}
          {paymentState === 'failure' && <p className="text-sm text-red-600">Payment failed. Please check details and retry.</p>}
        </div>
      ) : null}
    </div></div>;
}
