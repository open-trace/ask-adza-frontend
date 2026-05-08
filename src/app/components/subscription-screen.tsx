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
  const startCheckout = async () => { const selected = plans.find((p) => p.id === selectedPlanId); if (!selected) return setError('Select a plan.');
    const planType = resolvePlanType(selected);
    if (!planType) return setError('Unable to identify this subscription plan. Please try again.');
    console.log('Selected subscription planType:', planType);
    setCreatingIntent(true); setError('');
    try { await selectSubscription(planType); const intent = await createPaymentIntent(); setClientSecret(intent.clientSecret); setPaymentIntentId(intent.paymentIntentId); setPublishableKey(intent.publishableKey); }
    catch (err) { setError(handleApiError(err)); } finally { setCreatingIntent(false); } };
  const handleSuccess = async () => { const status = await isSubscriptionActive(); if (status.isActive) { setStatusMessage('Subscription active. Redirecting...'); onActivated(); } else { setError('Payment confirmed but subscription is still pending. Please refresh shortly.'); } };

  return <div className="min-h-screen flex bg-white dark:bg-[#131314] text-neutral-900 dark:text-white">
    <aside className="hidden md:flex w-64 border-r p-4 items-start gap-2"><LayoutDashboard className="w-4 h-4 mt-1"/><div><p className="font-medium">Ask ADZA</p><p className="text-xs text-neutral-500">Subscription required to unlock chat.</p></div></aside>
    <main className="flex-1 p-4 md:p-8"><div className="max-w-5xl mx-auto rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#171819] p-6 md:p-8 space-y-6 shadow-sm">
      <div className="space-y-2 text-center"><h1 className="text-2xl md:text-3xl font-semibold">Choose your Ask ADZA plan</h1><p className="text-sm md:text-base text-neutral-600 dark:text-neutral-300">Select a plan to unlock agricultural intelligence.</p></div>
      <div className="flex flex-wrap items-center justify-center gap-2 md:gap-3 text-sm"><span className={`px-3 py-1.5 rounded-full ${step>=1?'bg-[#166616]/10 text-[#166616]':'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-300'}`}>1. Select Plan</span><span className={`px-3 py-1.5 rounded-full ${step>=2?'bg-[#166616]/10 text-[#166616]':'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-300'}`}>2. Payment Details</span><span className={`px-3 py-1.5 rounded-full ${step>=3?'bg-[#166616]/10 text-[#166616]':'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-300'}`}>3. Confirmation</span></div>
      {loading ? <p>Loading plans...</p> : <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{plans.map((p)=>{ const isSelected = selectedPlanId===p.id; const isIntegrated = p.name.toLowerCase().includes('integrated'); return <button key={p.id} onClick={()=>setSelectedPlanId(p.id)} className={`text-left border rounded-2xl p-5 transition-all relative ${isSelected?'border-[#166616] bg-[#166616]/10':'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1e1f20]'} ${isIntegrated?'ring-1 ring-[#166616]/40':''}`}><div className="flex items-start justify-between gap-3"><p className="font-semibold text-base md:text-lg">{p.name}</p>{isSelected && <span className="text-xs bg-[#166616] text-white px-2.5 py-1 rounded-full">Selected</span>}</div><p className="mt-2 text-sm text-neutral-500 dark:text-neutral-300">{p.price ? `$${p.price}/${p.interval || 'month'}` : 'Price unavailable'}</p><p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">{isIntegrated ? 'Most complete access across Ask ADZA workflows.' : 'Unlock plan-specific agricultural intelligence and tools.'}</p>{isIntegrated && <p className="mt-3 text-xs text-[#166616] font-medium">Recommended for full platform coverage</p>}</button>;})}</div>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {statusMessage && <p className="text-sm text-[#166616]">{statusMessage}</p>}
      {selectedPlanId && !clientSecret && <div className="flex justify-stretch md:justify-end"><Button onClick={startCheckout} disabled={creatingIntent} className="w-full md:w-auto bg-[#166616] text-white">{creatingIntent ? 'Preparing payment...' : 'Continue to payment'}</Button></div>}
      {clientSecret && stripePromise && <div className="space-y-3"><div className="flex items-center gap-2 text-sm"><CreditCard className="w-4 h-4"/> Enter payment details.</div><Elements stripe={stripePromise}><PaymentForm clientSecret={clientSecret} paymentIntentId={paymentIntentId} onSuccess={handleSuccess} onFailure={setError} /></Elements><div className="flex items-center gap-2 text-xs text-neutral-500"><ShieldCheck className="w-3 h-3"/> Powered by Stripe</div></div>}
      {clientSecret && <div className="flex items-center gap-2 text-sm"><CheckCircle2 className="w-4 h-4 text-[#166616]"/> Complete payment to activate and access chat.</div>}
    </div></main></div>;
}
