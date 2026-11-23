import { useEffect, useMemo, useState } from 'react';
import { Check, CheckCircle2, ChevronDown, Lock } from 'lucide-react';
import { cn } from './ui/utils';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from './ui/command';
import { handleApiError } from '../../services/api';
import { isSubscriptionActive, selectSubscription } from '../../services/subscription';
import type { User } from '../../services/types';

const PLANS = [
  { name: 'Free', price: '$0', planType: 'Free', description: "Try Ask ADZA, explore Africa's agricultural intelligence with a handful of questions a month, no commitment.", active: true },
  { name: 'Farmers, Cooperatives & Communities', price: '$2.99/mo', description: 'Track rainfall, local yields, and market prices for your crops, in plain language.' },
  { name: 'Government & Public Institutions', price: '$9.99/mo', description: 'Explore production, climate, and food security patterns across regions, without waiting months for fragmented reports.' },
  { name: 'Research & Academia', price: '$12.99/mo', description: 'Dig into Africa\'s agricultural data with full methodological transparency — for papers, theses, teaching and policy research you can stand behind.' },
  { name: 'Foundations, NGOs & Development Partners', price: '$14.99/mo', description: 'Target programs, monitor field conditions, and back funding decisions with continuous intelligence.' },
  { name: 'Agribusinesses & Financial Institutions', price: '$24.99/mo', description: 'Assess production stability, market volatility, and regional risk to sharpen sourcing decisions.' },
  { name: 'Integrated Account', price: '$49.99/mo', description: 'Full cross-sector access for consultants, researchers, and teams.' },
];

const COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Antigua and Barbuda', 'Argentina', 'Armenia', 'Australia', 'Austria',
  'Azerbaijan', 'Bahamas', 'Bahrain', 'Bangladesh', 'Barbados', 'Belarus', 'Belgium', 'Belize', 'Benin', 'Bhutan',
  'Bolivia', 'Bosnia and Herzegovina', 'Botswana', 'Brazil', 'Brunei', 'Bulgaria', 'Burkina Faso', 'Burundi', 'Cabo Verde', 'Cambodia',
  'Cameroon', 'Canada', 'Central African Republic', 'Chad', 'Chile', 'China', 'Colombia', 'Comoros', 'Congo', 'Costa Rica',
  "Cote d'Ivoire", 'Croatia', 'Cuba', 'Cyprus', 'Czechia', 'Democratic Republic of the Congo', 'Denmark', 'Djibouti', 'Dominica', 'Dominican Republic',
  'Ecuador', 'Egypt', 'El Salvador', 'Equatorial Guinea', 'Eritrea', 'Estonia', 'Eswatini', 'Ethiopia', 'Fiji', 'Finland',
  'France', 'Gabon', 'Gambia', 'Georgia', 'Germany', 'Ghana', 'Greece', 'Grenada', 'Guatemala', 'Guinea',
  'Guinea-Bissau', 'Guyana', 'Haiti', 'Honduras', 'Hungary', 'Iceland', 'India', 'Indonesia', 'Iran', 'Iraq',
  'Ireland', 'Israel', 'Italy', 'Jamaica', 'Japan', 'Jordan', 'Kazakhstan', 'Kenya', 'Kiribati', 'Kuwait',
  'Kyrgyzstan', 'Laos', 'Latvia', 'Lebanon', 'Lesotho', 'Liberia', 'Libya', 'Liechtenstein', 'Lithuania', 'Luxembourg',
  'Madagascar', 'Malawi', 'Malaysia', 'Maldives', 'Mali', 'Malta', 'Marshall Islands', 'Mauritania', 'Mauritius', 'Mexico',
  'Micronesia', 'Moldova', 'Monaco', 'Mongolia', 'Montenegro', 'Morocco', 'Mozambique', 'Myanmar', 'Namibia', 'Nauru',
  'Nepal', 'Netherlands', 'New Zealand', 'Nicaragua', 'Niger', 'Nigeria', 'North Korea', 'North Macedonia', 'Norway', 'Oman',
  'Pakistan', 'Palau', 'Palestine', 'Panama', 'Papua New Guinea', 'Paraguay', 'Peru', 'Philippines', 'Poland', 'Portugal',
  'Qatar', 'Romania', 'Russia', 'Rwanda', 'Saint Kitts and Nevis', 'Saint Lucia', 'Saint Vincent and the Grenadines', 'Samoa', 'San Marino', 'Sao Tome and Principe',
  'Saudi Arabia', 'Senegal', 'Serbia', 'Seychelles', 'Sierra Leone', 'Singapore', 'Slovakia', 'Slovenia', 'Solomon Islands', 'Somalia',
  'South Africa', 'South Korea', 'South Sudan', 'Spain', 'Sri Lanka', 'Sudan', 'Suriname', 'Sweden', 'Switzerland', 'Syria',
  'Tajikistan', 'Tanzania', 'Thailand', 'Timor-Leste', 'Togo', 'Tonga', 'Trinidad and Tobago', 'Tunisia', 'Turkey', 'Turkmenistan',
  'Tuvalu', 'Uganda', 'Ukraine', 'United Arab Emirates', 'United Kingdom', 'United States', 'Uruguay', 'Uzbekistan', 'Vanuatu', 'Vatican City',
  'Venezuela', 'Vietnam', 'Yemen', 'Zambia', 'Zimbabwe',
];

export function SubscriptionScreen({ onActivated, user }: { onActivated: () => void; user: User }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selected] = useState('Free');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [agreements, setAgreements] = useState({ p: false, t: false, k: false });
  const [countryOpen, setCountryOpen] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', country: '', organization: '', role: '', usage: '' });
  const formValid = useMemo(() => form.fullName && form.email && form.country && form.role && form.usage, [form]);
  const canActivate = agreements.p && agreements.t && agreements.k;

  useEffect(() => {
    setForm((prev) => ({ ...prev, fullName: user.name || '', email: user.email || '' }));
  }, [user.name, user.email]);

  const activateFree = async () => {
    if (!canActivate) return;
    setLoading(true);
    setError('');
    try {
      await selectSubscription('Free');
      const check = await isSubscriptionActive();
      if (!check.isActive) throw new Error('Activation still pending. Please try again.');
      setSuccess('Free plan activated. Redirecting you to chat...');
      onActivated();
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return <div className="mx-auto w-full max-w-4xl max-h-[calc(100dvh-7rem)] overflow-y-auto overflow-x-hidden rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171819] p-4 sm:p-5 md:p-8 space-y-6 shadow-xl">
    <h1 className="text-2xl md:text-3xl font-semibold text-neutral-900 dark:text-white">Complete onboarding</h1>
    <p className="text-sm text-neutral-600 dark:text-neutral-300">Step {step} of 3</p>

    {step === 1 && <>
      <h2 className="text-lg font-medium text-neutral-900 dark:text-white">Select Plan</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PLANS.map((plan) => <button key={plan.name} disabled={!plan.active} className={`text-left rounded-2xl border p-4 ${plan.active ? 'border-[#166616] bg-[#166616]/10' : 'opacity-60 cursor-not-allowed border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1e1f20]'}`}><div className="flex justify-between gap-2"><p className="font-semibold text-neutral-900 dark:text-white">{plan.name}</p>{plan.active ? null : <span className="text-[10px] leading-none px-1.5 py-0.5 rounded-full bg-neutral-200 dark:bg-neutral-700">Coming soon</span>}</div><p className="text-[#166616] mt-1">{plan.price}</p><p className="text-sm mt-2 text-neutral-600 dark:text-neutral-300">{plan.description}</p>{!plan.active && <div className="mt-3 text-xs flex items-center gap-1 text-neutral-600 dark:text-neutral-300"><Lock className="w-3 h-3" />Temporarily unavailable</div>}</button>)}
      </div>
      <div className="flex justify-end"><Button onClick={() => setStep(2)} className="bg-[#166616] text-white hover:bg-[#115411]">Continue</Button></div>
    </>}

    {step === 2 && <>
      <h2 className="text-lg font-medium text-neutral-900 dark:text-white">Billing/Profile Details</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2"><Label>Full Name</Label><Input value={form.fullName} disabled className="h-12 rounded-xl border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800/70 text-neutral-600 dark:text-neutral-300" /></div>
        <div className="space-y-2"><Label>Email</Label><Input value={form.email} disabled className="h-12 rounded-xl border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800/70 text-neutral-600 dark:text-neutral-300" /></div>
        <div className="space-y-2"><Label>Country</Label>
          <Popover open={countryOpen} onOpenChange={setCountryOpen}>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" role="combobox" aria-expanded={countryOpen} className="h-12 w-full rounded-xl border-neutral-200 dark:border-neutral-700 px-3 justify-between font-normal hover:bg-transparent focus-visible:ring-[#166616]/20 focus-visible:border-[#166616]">
                <span className={cn('truncate', !form.country && 'text-neutral-500 dark:text-neutral-400')}>{form.country || 'Select your country'}</span>
                <ChevronDown className="h-4 w-4 shrink-0 opacity-60" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" sideOffset={8} className="z-[10050] w-[--radix-popover-trigger-width] p-0">
              <Command>
                <CommandInput placeholder="Search country..." className="h-11" />
                <CommandList>
                  <CommandEmpty>No country found.</CommandEmpty>
                  <CommandGroup>
                    {COUNTRIES.map((country) => (
                      <CommandItem
                        key={country}
                        value={country}
                        onSelect={() => {
                          setForm((prev) => ({ ...prev, country }));
                          setCountryOpen(false);
                        }}
                      >
                        <Check className={cn('mr-2 h-4 w-4', form.country === country ? 'opacity-100' : 'opacity-0')} />
                        {country}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
        <div className="space-y-2"><Label>Organization / Company (optional)</Label><Input value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} className="h-12 rounded-xl border-neutral-200 dark:border-neutral-700 focus:border-[#166616] focus:ring-[#166616]/20" /></div>
        <div className="space-y-2"><Label>Role / Profession</Label><Input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="h-12 rounded-xl border-neutral-200 dark:border-neutral-700 focus:border-[#166616] focus:ring-[#166616]/20" /></div>
        <div className="space-y-2"><Label>Intended Usage</Label><Input value={form.usage} onChange={(e) => setForm({ ...form, usage: e.target.value })} className="h-12 rounded-xl border-neutral-200 dark:border-neutral-700 focus:border-[#166616] focus:ring-[#166616]/20" /></div>
      </div>
      {!formValid && <p className="text-sm text-amber-600">Please complete required fields.</p>}
      <div className="flex justify-between"><Button variant="outline" onClick={() => setStep(1)}>Back</Button><Button onClick={() => setStep(3)} disabled={!formValid} className="bg-[#166616] text-white hover:bg-[#115411]">Continue</Button></div>
    </>}

    {step === 3 && <>
      <h2 className="text-lg font-medium text-neutral-900 dark:text-white">Agreements</h2>
      <div className="space-y-3 text-sm text-neutral-700 dark:text-neutral-200">
        <div className="flex items-start gap-2"><Checkbox checked={agreements.p} onCheckedChange={(v) => setAgreements({ ...agreements, p: Boolean(v) })} /><p>I agree to the <a className="text-[#166616] underline" target="_blank" rel="noreferrer" href="https://opentrace.africa/policies/ask-adza-privacy-policy/">Privacy Policy</a>.</p></div>
        <div className="flex items-start gap-2"><Checkbox checked={agreements.t} onCheckedChange={(v) => setAgreements({ ...agreements, t: Boolean(v) })} /><p>I agree to the <a className="text-[#166616] underline" target="_blank" rel="noreferrer" href="https://opentrace.africa/policies/ask-adza-terms-of-use/">Terms of Use</a>.</p></div>
        <div className="flex items-start gap-2"><Checkbox checked={agreements.k} onCheckedChange={(v) => setAgreements({ ...agreements, k: Boolean(v) })} /><p>I have reviewed the <a className="text-[#166616] underline" target="_blank" rel="noreferrer" href="https://opentrace.africa/knowledge-center/">Knowledge Centre</a> and ACF disclaimer.</p></div>
      </div>
      <div className="flex justify-between"><Button variant="outline" onClick={() => setStep(2)}>Back</Button><Button onClick={activateFree} disabled={!canActivate || loading} className="bg-[#166616] text-white hover:bg-[#115411]">{loading ? 'Activating...' : 'Activate Free Plan'}</Button></div>
    </>}

    {success && <p className="text-sm text-[#166616] flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{success}</p>}
    {error && <p className="text-sm text-red-600">{error}</p>}
    <p className="text-xs text-neutral-500 dark:text-neutral-400">Selected plan: {selected}</p>
  </div>;
}
