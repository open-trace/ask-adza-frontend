import { useMemo, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from './ui/command';
import { handleApiError } from '../../services/api';
import { isSubscriptionActive, selectSubscription } from '../../services/subscription';
import type { User } from '../../services/types';
import { COUNTRIES, ROLE_OPTIONS } from './pricing-data';
import { cn } from './ui/utils';

export function CheckoutPage({ user, onActivated }: { user: User; onActivated: () => void }) {
  const [country, setCountry] = useState(''); const [countryOpen, setCountryOpen] = useState(false);
  const [org, setOrg] = useState(''); const [role, setRole] = useState(''); const [roleOpen, setRoleOpen] = useState(false);
  const [usage, setUsage] = useState(''); const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  const [agreeP, setAgreeP] = useState(false); const [agreeT, setAgreeT] = useState(false); const [agreeK, setAgreeK] = useState(false);
  const canActivate = useMemo(() => country && role && usage && agreeP && agreeT && agreeK, [country, role, usage, agreeP, agreeT, agreeK]);

  const activate = async () => {
    if (!canActivate) return;
    setLoading(true); setError('');
    try { await selectSubscription('Free'); const check = await isSubscriptionActive(); if (!check.isActive) throw new Error('Activation pending'); onActivated(); }
    catch (e) { setError(handleApiError(e)); }
    finally { setLoading(false); }
  };

  return <div className="min-h-screen bg-gradient-to-b from-[#0f1115] via-[#11141a] to-[#0f1218] px-4 py-8 md:px-8 text-white">
    <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-[1.2fr,0.8fr] gap-6">
      <div className="rounded-3xl border border-white/15 bg-white/5 p-6 md:p-8 space-y-6 backdrop-blur-xl">
        <a href="/pricing" className="text-sm text-neutral-300 hover:text-white">← Back to pricing</a>
        <h1 className="text-3xl font-semibold">Complete your onboarding</h1>
        <div className="space-y-5"><h2 className="text-xl font-semibold">Profile Details</h2>
          <div className="space-y-2"><Label>Full Name</Label><Input value={user.name || ''} readOnly className="h-12 rounded-xl border-white/20 bg-white/10 text-white" /></div>
          <div className="space-y-2"><Label>Email</Label><Input value={user.email || ''} readOnly className="h-12 rounded-xl border-white/20 bg-white/10 text-white" /></div>
          <div className="space-y-2"><Label>Country</Label><Popover open={countryOpen} onOpenChange={setCountryOpen}><PopoverTrigger asChild><Button variant="outline" className="h-12 w-full rounded-xl border-white/20 bg-white/10 justify-between font-normal hover:bg-white/15"><span className={cn(!country && 'text-neutral-400')}>{country || 'Select country'}</span><ChevronDown className="h-4 w-4" /></Button></PopoverTrigger><PopoverContent className="w-[--radix-popover-trigger-width] p-0"><Command><CommandInput placeholder="Search country..." /><CommandList><CommandEmpty>No country found.</CommandEmpty><CommandGroup>{COUNTRIES.map((c) => <CommandItem key={c} value={c} onSelect={() => { setCountry(c); setCountryOpen(false); }}><Check className={cn('mr-2 h-4 w-4', country === c ? 'opacity-100' : 'opacity-0')} />{c}</CommandItem>)}</CommandGroup></CommandList></Command></PopoverContent></Popover></div>
          <div className="space-y-2"><Label>Organization / Company Name</Label><Input value={org} onChange={(e) => setOrg(e.target.value)} className="h-12 rounded-xl border-white/20 bg-white/10 text-white" /></div>
          <div className="space-y-2"><Label>Role / Profession</Label><Popover open={roleOpen} onOpenChange={setRoleOpen}><PopoverTrigger asChild><Button variant="outline" className="h-12 w-full rounded-xl border-white/20 bg-white/10 justify-between font-normal hover:bg-white/15"><span className={cn(!role && 'text-neutral-400')}>{role || 'Select role / profession'}</span><ChevronDown className="h-4 w-4" /></Button></PopoverTrigger><PopoverContent className="w-[--radix-popover-trigger-width] p-0"><Command><CommandInput placeholder="Search role..." /><CommandList><CommandEmpty>No role found.</CommandEmpty><CommandGroup>{ROLE_OPTIONS.map((r) => <CommandItem key={r} value={r} onSelect={() => { setRole(r); setRoleOpen(false); }}><Check className={cn('mr-2 h-4 w-4', role === r ? 'opacity-100' : 'opacity-0')} />{r}</CommandItem>)}</CommandGroup></CommandList></Command></PopoverContent></Popover></div>
          <div className="space-y-2"><Label>Intended Usage</Label><Textarea value={usage} onChange={(e) => setUsage(e.target.value)} className="min-h-28 rounded-xl border-white/20 bg-white/10 text-white" /></div>
        </div>
        <div className="space-y-3 text-sm"><h3 className="font-semibold">Terms acceptance (required)</h3>
          <label className="flex gap-2"><Checkbox checked={agreeP} onCheckedChange={(v) => setAgreeP(Boolean(v))} /><span>I agree to the <a className="underline" href="https://opentrace.africa/policies/ask-adza-privacy-policy/" target="_blank" rel="noreferrer">Privacy Policy</a>.</span></label>
          <label className="flex gap-2"><Checkbox checked={agreeT} onCheckedChange={(v) => setAgreeT(Boolean(v))} /><span>I agree to the <a className="underline" href="https://opentrace.africa/policies/ask-adza-terms-of-use/" target="_blank" rel="noreferrer">Terms of Use</a>.</span></label>
          <label className="flex gap-2"><Checkbox checked={agreeK} onCheckedChange={(v) => setAgreeK(Boolean(v))} /><span>I agree to the <a className="underline" href="https://opentrace.africa/knowledge-center/" target="_blank" rel="noreferrer">Knowledge Centre</a> disclaimer.</span></label>
        </div>
      </div>
      <div className="rounded-3xl border border-white/20 bg-white/10 p-6 md:p-8 h-fit space-y-5 backdrop-blur-xl">
        <h2 className="text-2xl font-semibold">Selected plan summary</h2><p className="font-semibold">Free</p><p className="text-4xl font-bold">$0</p>
        <p className="text-sm text-neutral-200">Try Ask ADZA; explore Africa's agricultural intelligence with a handful of questions a month, no commitment.</p>
        <ul className="space-y-2 text-sm text-neutral-200"><li>• 5 queries per month</li><li>• One country at a time</li><li>• Top-line insights only</li><li>• Generic (stakeholder-agnostic) experience</li><li>• Email sign-up required</li></ul>
        <Button disabled={!canActivate || loading} onClick={activate} className="w-full h-12 rounded-full bg-white text-black hover:bg-white/90">{loading ? 'Activating...' : 'Activate Free Plan'}</Button>
        {error && <p className="text-sm text-red-300">{error}</p>}
      </div>
    </div>
  </div>;
}
