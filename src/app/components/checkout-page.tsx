import { useMemo, useState } from 'react';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { handleApiError } from '../../services/api';
import { isSubscriptionActive, selectSubscription } from '../../services/subscription';
import type { User } from '../../services/types';
import { COUNTRIES, ROLE_OPTIONS } from './pricing-data';

export function CheckoutPage({ user, onActivated }: { user: User; onActivated: () => void }) {
  const [country, setCountry] = useState(''); const [org, setOrg] = useState(''); const [role, setRole] = useState('');
  const [roleOther, setRoleOther] = useState(''); const [usage, setUsage] = useState(''); const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  const [agreeP, setAgreeP] = useState(false); const [agreeT, setAgreeT] = useState(false); const [agreeK, setAgreeK] = useState(false);
  const canActivate = useMemo(() => country && role && usage && agreeP && agreeT && agreeK, [country, role, usage, agreeP, agreeT, agreeK]);

  const activate = async () => {
    if (!canActivate) return;
    setLoading(true); setError('');
    try { await selectSubscription('Free'); const check = await isSubscriptionActive(); if (!check.isActive) throw new Error('Activation pending'); onActivated(); }
    catch (e) { setError(handleApiError(e)); }
    finally { setLoading(false); }
  };

  return <div className="min-h-screen bg-neutral-50 dark:bg-[#101111] px-4 py-8 md:px-8">
    <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#18191a] p-6 space-y-5">
        <a href="/pricing" className="text-sm text-[#166616]">← Back to pricing</a>
        <div className="space-y-4"><h2 className="text-xl font-semibold">Profile details</h2>
          <div className="space-y-2"><Label>Full Name</Label><Input value={user.name || ''} readOnly className="h-12 rounded-xl" /></div>
          <div className="space-y-2"><Label>Email</Label><Input value={user.email || ''} readOnly className="h-12 rounded-xl" /></div>
          <div className="space-y-2"><Label>Country</Label><Select value={country} onValueChange={setCountry}><SelectTrigger className="h-12 rounded-xl"><SelectValue placeholder="Select country" /></SelectTrigger><SelectContent>{COUNTRIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label>Organization / Company Name (optional)</Label><Input value={org} onChange={(e) => setOrg(e.target.value)} className="h-12 rounded-xl" /></div>
          <div className="space-y-2"><Label>Role / Profession</Label><Select value={role} onValueChange={setRole}><SelectTrigger className="h-12 rounded-xl"><SelectValue placeholder="Select role" /></SelectTrigger><SelectContent>{ROLE_OPTIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></div>
          {role === 'Other' && <div className="space-y-2"><Label>Specify role</Label><Input value={roleOther} onChange={(e) => setRoleOther(e.target.value)} className="h-12 rounded-xl" /></div>}
          <div className="space-y-2"><Label>Intended Usage</Label><Textarea value={usage} onChange={(e) => setUsage(e.target.value)} className="min-h-24 rounded-xl" /></div>
        </div>
        <div className="space-y-3 text-sm"><h3 className="font-semibold">Agreement</h3>
          <label className="flex gap-2"><Checkbox checked={agreeP} onCheckedChange={(v) => setAgreeP(Boolean(v))} /><span>I've read and agree to the <a className="underline text-[#166616]" href="https://opentrace.africa/policies/ask-adza-privacy-policy/" target="_blank" rel="noreferrer">Privacy Policy</a>.</span></label>
          <label className="flex gap-2"><Checkbox checked={agreeT} onCheckedChange={(v) => setAgreeT(Boolean(v))} /><span>I've read and agree to the <a className="underline text-[#166616]" href="https://opentrace.africa/policies/ask-adza-terms-of-use/" target="_blank" rel="noreferrer">Terms of Use</a>.</span></label>
          <label className="flex gap-2"><Checkbox checked={agreeK} onCheckedChange={(v) => setAgreeK(Boolean(v))} /><span>I've reviewed the <a className="underline text-[#166616]" href="https://opentrace.africa/knowledge-center/" target="_blank" rel="noreferrer">Knowledge Centre</a> and understand Ask ADZA limitations.</span></label>
        </div>
      </div>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#18191a] p-6 h-fit space-y-4">
        <h2 className="text-xl font-semibold">Selected plan</h2><p className="font-semibold">Free</p><p className="text-2xl text-[#166616] font-semibold">$0</p><ul className="text-sm list-disc pl-5 text-neutral-600 dark:text-neutral-300"><li>5 queries per month</li><li>One country at a time</li><li>Top-line insights only</li></ul>
        <Button disabled={!canActivate || loading} onClick={activate} className="w-full bg-[#166616] hover:bg-[#115411]">{loading ? 'Activating...' : 'Activate free plan'}</Button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </div>
  </div>;
}
