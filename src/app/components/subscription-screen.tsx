import { useEffect, useMemo, useState } from 'react';
import { CardElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { CheckCircle2, CreditCard, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { Button } from './ui/button';
import { handleApiError } from '../../services/api';
import { createPaymentIntent, confirmPayment } from '../../services/payment';
import { getSubscriptionPlans, isSubscriptionActive, selectSubscription } from '../../services/subscription';
import type { SubscriptionPlan } from '../../services/types';

function PaymentForm({ clientSecret, paymentIntentId, onSuccess, onFailure }: any) {
  const stripe = useStripe(); const elements = useElements(); const [isSubmitting, setIsSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => { e.preventDefault(); if (!stripe || !elements) return onFailure('Payment engine loading.');
    setIsSubmitting(true); try { const card = elements.getElement(CardElement); if (!card) throw new Error('Card details required.');
      const result = await stripe.confirmCardPayment(clientSecret, { payment_method: { card } }); if (result.error) throw new Error(result.error.message);
      await confirmPayment(paymentIntentId); await onSuccess(); } catch (error) { onFailure(handleApiError(error)); } finally { setIsSubmitting(false); } };
  return <form onSubmit={handleSubmit} className="space-y-3"><div className="rounded-xl border p-4 bg-white dark:bg-[#1e1f20]"><CardElement /></div><Button type="submit" disabled={!stripe || isSubmitting} className="w-full bg-[#166616] text-white">{isSubmitting ? 'Processing payment...' : 'Pay & activate'}</Button></form>;
}

export function SubscriptionScreen({ onActivated }: { onActivated: () => void }) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]); const [selectedPlanId, setSelectedPlanId] = useState('');
  const [clientSecret, setClientSecret] = useState(''); const [paymentIntentId, setPaymentIntentId] = useState(''); const [publishableKey, setPublishableKey] = useState('');
  const [loading, setLoading] = useState(true); const [creatingIntent, setCreatingIntent] = useState(false); const [error, setError] = useState(''); const [statusMessage, setStatusMessage] = useState('');
  useEffect(() => { (async () => { try { setPlans(await getSubscriptionPlans()); } catch (err) { setError(handleApiError(err)); } finally { setLoading(false); } })(); }, []);
  const stripePromise = useMemo(() => (publishableKey ? loadStripe(publishableKey) : null), [publishableKey]);
  const step = !selectedPlanId ? 1 : !clientSecret ? 2 : 3;
  const startCheckout = async () => { const selected = plans.find((p) => p.id === selectedPlanId); if (!selected) return setError('Select a plan.'); setCreatingIntent(true); setError('');
    try { await selectSubscription(selected.planType); const intent = await createPaymentIntent(); setClientSecret(intent.clientSecret); setPaymentIntentId(intent.paymentIntentId); setPublishableKey(intent.publishableKey); }
    catch (err) { setError(handleApiError(err)); } finally { setCreatingIntent(false); } };
  const handleSuccess = async () => { const status = await isSubscriptionActive(); if (status.isActive) { setStatusMessage('Subscription active. Redirecting...'); onActivated(); } else { setError('Payment confirmed but subscription is still pending. Please refresh shortly.'); } };

  return <div className="min-h-screen flex bg-white dark:bg-[#131314] text-neutral-900 dark:text-white">
    <aside className="hidden md:flex w-64 border-r p-4 items-start gap-2"><LayoutDashboard className="w-4 h-4 mt-1"/><div><p className="font-medium">Ask ADZA</p><p className="text-xs text-neutral-500">Subscription required to unlock chat.</p></div></aside>
    <main className="flex-1 p-4 md:p-8"><div className="max-w-3xl mx-auto rounded-2xl border p-6 space-y-5">
      <div className="flex items-center justify-between text-sm"><span className={step>=1?'text-[#166616]':'text-neutral-400'}>1. Select plan</span><span className={step>=2?'text-[#166616]':'text-neutral-400'}>2. Payment details</span><span className={step>=3?'text-[#166616]':'text-neutral-400'}>3. Confirmation</span></div>
      {loading ? <p>Loading plans...</p> : <div className="grid gap-3">{plans.map((p)=><button key={p.id} onClick={()=>setSelectedPlanId(p.id)} className={`text-left border rounded-xl p-4 ${selectedPlanId===p.id?'border-[#166616] bg-[#166616]/10':'border-neutral-200'}`}><p className="font-medium">{p.name}</p><p className="text-sm text-neutral-500">{p.price ? `$${p.price}/${p.interval || 'month'}` : 'Price unavailable'}</p></button>)}</div>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {statusMessage && <p className="text-sm text-[#166616]">{statusMessage}</p>}
      {selectedPlanId && !clientSecret && <Button onClick={startCheckout} disabled={creatingIntent} className="bg-[#166616] text-white">{creatingIntent ? 'Preparing payment...' : 'Continue to payment'}</Button>}
      {clientSecret && stripePromise && <div className="space-y-3"><div className="flex items-center gap-2 text-sm"><CreditCard className="w-4 h-4"/> Enter payment details.</div><Elements stripe={stripePromise}><PaymentForm clientSecret={clientSecret} paymentIntentId={paymentIntentId} onSuccess={handleSuccess} onFailure={setError} /></Elements><div className="flex items-center gap-2 text-xs text-neutral-500"><ShieldCheck className="w-3 h-3"/> Powered by Stripe</div></div>}
      {clientSecret && <div className="flex items-center gap-2 text-sm"><CheckCircle2 className="w-4 h-4 text-[#166616]"/> Complete payment to activate and access chat.</div>}
    </div></main></div>;
}
