import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { handleApiError } from '../../services/api';
import { isSubscriptionActive, selectSubscription } from '../../services/subscription';

const PLANS = [
  { name: 'Free', price: '$0', planType: 'Free', description: "Try Ask ADZA, explore Africa's agricultural intelligence with a handful of questions a month, no commitment.", unlocks: ['5 queries/mo', 'one country at a time', 'top-line insights only', 'no comparisons, exports, or historical trends', 'email sign-up required'], active: true },
  { name: 'Farmers, Cooperatives & Communities', price: '$2.99/mo', description: 'Track rainfall, local yields, and market prices for your crops, in plain language.', unlocks: ['Localized regional insights', 'crop & price queries', 'mobile-friendly outputs', '50 queries/mo'] },
  { name: 'Government & Public Institutions', price: '$9.99/mo', description: 'Explore production, climate, and food security patterns across regions, without waiting months for fragmented reports.', unlocks: ['National + sub-national queries', 'historical trend comparisons', 'ACF-attributed sources', '200 queries/mo'] },
  { name: 'Foundations, NGOs & Development Partners', price: '$14.99/mo', description: 'Target programs, monitor field conditions, and back funding decisions with continuous, evidence-based intelligence.', unlocks: ['Everything in Government', 'multi-region overlap analysis', 'program-area monitoring', 'exportable insights', '400 queries/mo'] },
  { name: 'Agribusinesses & Financial Institutions', price: '$24.99/mo', description: 'Assess production stability, market volatility, and regional risk to sharpen sourcing, lending, and investment decisions.', unlocks: ['Everything in NGO', 'market & price volatility', 'sourcing risk profiles', 'cross-country comparison', '800 queries/mo'] },
  { name: 'Integrated Account', price: '$49.99/mo', description: 'Full cross-sector access for consultants, researchers, and teams working across multiple stakeholder lenses.', unlocks: ['All lenses combined', 'unlimited fair-use queries', 'priority support', 'early access to new features'] },
];

export function SubscriptionScreen({ onActivated }: { onActivated: () => void }) {
  const [selected, setSelected] = useState('Free');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [agreements, setAgreements] = useState({ p: false, t: false, k: false });
  const [form, setForm] = useState({ fullName: '', email: '', country: '', organization: '', role: '', usage: '' });
  const formValid = useMemo(() => form.fullName && form.email && form.country && form.role && form.usage, [form]);
  const canActivate = selected === 'Free' && formValid && agreements.p && agreements.t && agreements.k;

  useEffect(() => {
    setError('');
  }, [selected, agreements, form]);

  const activateFree = async () => {
    if (!canActivate) return;
    setLoading(true);
    try {
      await selectSubscription('Free');
      const check = await isSubscriptionActive();
      if (!check.isActive) throw new Error('Activation still pending. Please try again.');
      setSuccess('Free plan activated. Redirecting you to chat...');
      onActivated();
    } catch (err) {
      setError(handleApiError(err));
    } finally { setLoading(false); }
  };

  return <div className="min-h-screen bg-white dark:bg-[#131314] text-neutral-900 dark:text-white relative">
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-[260px_1fr]">
      <aside className="hidden md:flex border-r border-neutral-200 dark:border-neutral-800 p-4">Sidebar</aside>
      <main className="p-4 md:p-6"><div className="h-full rounded-2xl border border-neutral-200/60 dark:border-neutral-800/60 bg-neutral-50/70 dark:bg-[#171819] p-4 text-neutral-500">Complete onboarding to start chatting.<div className="mt-4 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-4">Chat input disabled until plan activation.</div></div></main>
    </div>

    <div className="absolute inset-0 bg-black/35 backdrop-blur-[2px] p-4 md:p-8 overflow-auto">
      <div className="mx-auto max-w-6xl rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#171819]/95 p-5 md:p-8 space-y-6">
        <h1 className="text-2xl md:text-3xl font-semibold">Choose your Ask ADZA plan</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {PLANS.map((plan) => <button key={plan.name} disabled={!plan.active} onClick={() => plan.active && setSelected(plan.name)} className={`text-left rounded-2xl border p-4 ${plan.active ? 'hover:border-[#166616]/60' : 'opacity-60 cursor-not-allowed'} ${selected===plan.name ? 'border-[#166616] bg-[#166616]/10' : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1e1f20]'}`}><div className="flex justify-between gap-2"><p className="font-semibold">{plan.name}</p>{plan.active ? null : <span className="text-xs px-2 py-1 rounded-full bg-neutral-200 dark:bg-neutral-700">Coming soon</span>}</div><p className="text-[#166616] mt-1">{plan.price}</p><p className="text-sm mt-2 text-neutral-600 dark:text-neutral-300">{plan.description}</p><ul className="mt-3 space-y-1 text-sm">{plan.unlocks.map((f)=><li key={f}>• {f}</li>)}</ul>{!plan.active && <div className="mt-3 text-xs flex items-center gap-1"><Lock className="w-3 h-3"/>Temporarily unavailable</div>}</button>)}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {['fullName','email','country','organization','role','usage'].map((k)=> <div key={k} className={k==='usage'?'md:col-span-2':''}><Label className="capitalize">{k==='fullName'?'Full Name':k==='organization'?'Organization / Company (optional)':k==='role'?'Role / Profession':k==='usage'?'Intended Usage':k}</Label><Input value={(form as any)[k]} onChange={(e)=>setForm({...form,[k]:e.target.value})} /></div>)}
        </div>
        {!formValid && <p className="text-sm text-amber-600">Please complete all required billing/profile details.</p>}

        <div className="space-y-3 text-sm">
          <div className="flex items-start gap-2"><Checkbox checked={agreements.p} onCheckedChange={(v)=>setAgreements({...agreements,p:Boolean(v)})}/><p>I've read and agree to the <a className="text-[#166616] underline" target="_blank" rel="noreferrer" href="https://opentrace.africa/policies/ask-adza-privacy-policy/">Privacy Policy</a> — How OpenTrace collects, uses, and protects your information.</p></div>
          <div className="flex items-start gap-2"><Checkbox checked={agreements.t} onCheckedChange={(v)=>setAgreements({...agreements,t:Boolean(v)})}/><p>I've read and agree to the <a className="text-[#166616] underline" target="_blank" rel="noreferrer" href="https://opentrace.africa/policies/ask-adza-terms-of-use/">Terms of Use</a> — The rules of using Ask ADZA, including how access works and where our responsibility begins and ends.</p></div>
          <div className="flex items-start gap-2"><Checkbox checked={agreements.k} onCheckedChange={(v)=>setAgreements({...agreements,k:Boolean(v)})}/><p>I've reviewed the <a className="text-[#166616] underline" target="_blank" rel="noreferrer" href="https://opentrace.africa/knowledge-center/">Knowledge Centre</a> and understand how Ask ADZA works — Ask ADZA generates intelligence from validated but imperfect data. Every output carries a confidence indicator from our ADZA Confidence Framework (ACF). Insights are not professional, financial, agronomic, or policy advice — users remain responsible for how they interpret and act on them.</p></div>
        </div>

        <Button onClick={activateFree} disabled={!canActivate || loading} className="bg-[#166616] text-white hover:bg-[#115411]">{loading ? 'Activating...' : 'Activate Free Plan'}</Button>
        {success && <p className="text-sm text-[#166616] flex items-center gap-2"><CheckCircle2 className="w-4 h-4"/>{success}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </div>
  </div>;
}
