import { useMemo, useState } from 'react';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { handleApiError } from '../../services/api';
import { isSubscriptionActive, selectSubscription } from '../../services/subscription';
import type { User } from '../../services/types';
import { COUNTRIES, ROLE_OPTIONS } from './pricing-data';
import { BottomUserMenu } from './bottom-user-menu';
import { useTheme } from './theme-provider';
import { Moon, Sun } from 'lucide-react';

export function CheckoutPage({ user, onActivated }: { user: User; onActivated: () => void }) {
  const { theme, toggleTheme } = useTheme();
  const [country, setCountry] = useState('');
  const [org, setOrg] = useState(''); const [role, setRole] = useState('');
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

  return <div className="min-h-screen bg-gradient-to-b from-neutral-100 via-neutral-50 to-white px-4 py-8 text-neutral-900 dark:from-[#0f1115] dark:via-[#11141a] dark:to-[#0f1218] dark:text-white md:px-6 lg:px-8 xl:px-10">
    <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.75fr]">
      <div className="space-y-6 rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-white/15 dark:bg-white/5 dark:shadow-none md:p-8">
        <div className="flex items-center justify-between">
          <a href="/pricing" className="text-sm text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white">← Back to pricing</a>
          <button type="button" onClick={toggleTheme} className={`rounded-lg p-2 ${theme === 'dark' ? 'text-white hover:bg-[#2d2e2f]' : 'text-neutral-900 hover:bg-neutral-100'}`} title="Toggle theme">
            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>
        </div>
        <h1 className="text-3xl font-semibold">Complete your onboarding</h1>
        <div className="space-y-5"><h2 className="text-xl font-semibold">Profile Details</h2>
          <div className="space-y-2"><Label>Full Name</Label><Input value={user.name || ''} readOnly className="h-12 rounded-xl border-neutral-300 bg-neutral-50 text-neutral-700 dark:border-white/20 dark:bg-white/10 dark:text-white" /></div>
          <div className="space-y-2"><Label>Email</Label><Input value={user.email || ''} readOnly className="h-12 rounded-xl border-neutral-300 bg-neutral-50 text-neutral-700 dark:border-white/20 dark:bg-white/10 dark:text-white" /></div>
          <div className="space-y-2"><Label>Country</Label><select required value={country} onChange={(e) => setCountry(e.target.value)} className="h-12 w-full rounded-xl border border-neutral-300 bg-white px-3 text-neutral-900 focus:border-[#166616] focus:outline-none dark:border-white/20 dark:bg-white/10 dark:text-white"><option value="" disabled>Select country</option>{COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
          <div className="space-y-2"><Label>Organization / Company Name</Label><Input value={org} onChange={(e) => setOrg(e.target.value)} className="h-12 rounded-xl border-neutral-300 bg-white text-neutral-900 dark:border-white/20 dark:bg-white/10 dark:text-white" /></div>
          <div className="space-y-2"><Label>Role / Profession</Label><select required value={role} onChange={(e) => setRole(e.target.value)} className="h-12 w-full rounded-xl border border-neutral-300 bg-white px-3 text-neutral-900 focus:border-[#166616] focus:outline-none dark:border-white/20 dark:bg-white/10 dark:text-white"><option value="" disabled>Select role / profession</option>{ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}</select></div>
          <div className="space-y-2"><Label>Intended Usage</Label><Textarea value={usage} onChange={(e) => setUsage(e.target.value)} className="min-h-28 rounded-xl border-neutral-300 bg-white text-neutral-900 dark:border-white/20 dark:bg-white/10 dark:text-white" /></div>
        </div>
        <div className="space-y-3"><h3 className="font-semibold">Terms acceptance (required)</h3>
          <div className="space-y-2.5 text-[11px] font-normal leading-[1.5] text-neutral-700 dark:text-neutral-200 sm:text-[12px] lg:text-[12px]">
            <label className="flex items-start gap-2.5"><Checkbox checked={agreeP} onCheckedChange={(v) => setAgreeP(Boolean(v))} /><span>I've read and agree to the <a className="font-medium text-[#166616] underline decoration-[#166616] underline-offset-2" href="https://opentrace.africa/policies/ask-adza-privacy-policy/" target="_blank" rel="noreferrer">Privacy Policy</a> — How OpenTrace collects, uses, and protects your information.</span></label>
            <label className="flex items-start gap-2.5"><Checkbox checked={agreeT} onCheckedChange={(v) => setAgreeT(Boolean(v))} /><span>I've read and agree to the <a className="font-medium text-[#166616] underline decoration-[#166616] underline-offset-2" href="https://opentrace.africa/policies/ask-adza-terms-of-use/" target="_blank" rel="noreferrer">Terms of Use</a> — The rules of using Ask ADZA, including how access works and where our responsibility begins and ends.</span></label>
            <label className="flex items-start gap-2.5"><Checkbox checked={agreeK} onCheckedChange={(v) => setAgreeK(Boolean(v))} /><span>I've reviewed the <a className="font-medium text-[#166616] underline decoration-[#166616] underline-offset-2" href="https://opentrace.africa/knowledge-center/" target="_blank" rel="noreferrer">Knowledge Centre</a> and understand how Ask ADZA works — Ask ADZA generates intelligence from validated but imperfect data. Every output carries a confidence indicator from our ADZA Confidence Framework (ACF). Insights are not professional, financial, agronomic, or policy advice — users remain responsible for how they interpret and act on them.</span></label>
          </div>
        </div>
      </div>
      <div className="h-fit space-y-5 rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-white/20 dark:bg-white/10 dark:shadow-none md:sticky md:top-6 md:p-8">
        <h2 className="text-2xl font-semibold">Selected plan summary</h2><p className="font-semibold">Free</p><p className="text-4xl font-bold">$0</p>
        <p className="text-sm text-neutral-600 dark:text-neutral-200">Try Ask ADZA; explore Africa's agricultural intelligence with a handful of questions a month, no commitment.</p>
        <ul className="space-y-2 text-sm text-neutral-600 dark:text-neutral-200"><li>• 5 queries per month</li><li>• One country at a time</li><li>• Top-line insights only</li><li>• Generic (stakeholder-agnostic) experience</li><li>• Email sign-up required</li></ul>
        <Button disabled={!canActivate || loading} onClick={activate} className="h-12 w-full rounded-full bg-[#166616] text-white hover:bg-[#0f4d0f]">{loading ? 'Activating...' : 'Activate Free Plan'}</Button>
        {error && <p className="text-sm text-red-600 dark:text-red-300">{error}</p>}
      </div>
    </div>
    <BottomUserMenu user={user} />
  </div>;
}
