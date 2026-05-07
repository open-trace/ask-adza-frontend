import { useEffect, useState } from 'react';
import { Button } from './ui/button';
import { handleApiError } from '../../services/api';
import { createPaymentIntent, confirmPayment } from '../../services/payment';
import { getSubscriptionPlans, isSubscriptionActive, selectSubscription } from '../../services/subscription';
import type { SubscriptionPlan } from '../../services/types';

export function SubscriptionScreen({ onActivated }: { onActivated: () => void }) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [paymentIntentId, setPaymentIntentId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [publishableKey, setPublishableKey] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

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
    if (!selected) return;
    setError('');
    try {
      await selectSubscription(selected);
      const intent = await createPaymentIntent();
      setPaymentIntentId(intent.paymentIntentId);
      setClientSecret(intent.clientSecret);
      setPublishableKey(intent.publishableKey);
    } catch (err) {
      setError(handleApiError(err));
    }
  };

  const finalizePayment = async () => {
    if (!paymentIntentId) return;
    try {
      await confirmPayment(paymentIntentId);
      const status = await isSubscriptionActive();
      if (status.isActive) onActivated();
      else setError('Payment confirmation received, but subscription is not active yet. Please try again in a moment.');
    } catch (err) {
      setError(handleApiError(err));
    }
  };

  return <div className="min-h-screen bg-white flex items-center justify-center p-6"><div className="w-full max-w-2xl rounded-2xl border border-neutral-200 p-6 space-y-5"><h2 className="text-2xl text-neutral-900">Choose a subscription to continue</h2>{loading ? <p>Loading plans...</p> : <div className="grid gap-3">{plans.map((p) => <button key={p.planType} onClick={() => setSelected(p.planType)} className={`text-left border rounded-xl p-4 ${selected === p.planType ? 'border-[#166616] bg-[#166616]/5' : 'border-neutral-200'}`}><p className="font-medium">{p.name ?? p.planType}</p><p className="text-sm text-neutral-600">{p.currency} {Number(p.amount) / 100}</p></button>)}</div>}{error && <p className="text-sm text-red-600">{error}</p>}{!paymentIntentId ? <Button disabled={!selected} className="bg-[#166616] text-white" onClick={startCheckout}>Continue to Payment</Button> : <div className="space-y-3 rounded-xl border border-neutral-200 p-4"><p className="text-sm text-neutral-600">Use your Stripe checkout flow with the payment details below, then confirm payment.</p><p className="text-xs break-all text-neutral-500">clientSecret: {clientSecret}</p><p className="text-xs break-all text-neutral-500">publishableKey: {publishableKey}</p><Button className="bg-[#166616] text-white" onClick={finalizePayment}>I completed payment, confirm</Button></div>}</div></div>;
}
