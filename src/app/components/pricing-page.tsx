import { ArrowRight, Check, Mail, Moon, Sun } from 'lucide-react';
import { Button } from './ui/button';
import type { User } from '../../services/types';
import { BottomUserMenu } from './bottom-user-menu';
import { useTheme } from './theme-provider';

const plans = [
  {
    name: 'Free',
    price: '$0',
    description: "Try Ask ADZA; explore Africa's agricultural intelligence with a handful of questions a month, no commitment.",
    target: 'Curious users, casual explorers, prospective subscribers, journalists, students.',
    unlocked: [
      '5 queries per month',
      'One country at a time',
      'Top-line insights only',
      'Generic (stakeholder-agnostic) experience',
      'Email sign-up required',
    ],
    locked: [
      'No cross-country comparison',
      'No historical trend analysis',
      'No exports or downloads',
      'No stakeholder-specific lens',
      '“See how this question plays out across regions — upgrade to compare.”',
    ],
    cta: 'Continue with Free',
    enabled: true,
  },
  {
    name: 'Farmers, Cooperatives & Communities',
    price: '$2.99/month',
    description: 'Track rainfall, local yields, and market prices for your crops in plain language.',
    target: 'Smallholder farmers, cooperative members, lead farmers, community organizers, extension agents working at the grassroots level.',
    unlocked: ['50 queries per month', 'Localized regional and district-level insights', 'Crop-specific queries (yield, rainfall, price)', 'Mobile-friendly simplified outputs', 'Plain-language responses'],
    locked: ['No multi-country comparison', 'No institutional-grade analysis', 'No data exports beyond personal use'], cta: 'Coming Soon', enabled: false,
  },
  {
    name: 'Government & Public Institutions',
    price: '$9.99/month',
    description: 'Explore production, climate, and food security patterns across regions without waiting months for fragmented reports.',
    target: 'Individual policy analysts, planning officers, M&E staff, ministry researchers.',
    unlocked: ['200 queries per month', 'National and sub-national queries', 'Historical trend comparisons', 'Climate, production, food security indicators', 'ACF (Confidence Framework) source attribution'],
    locked: ['No cross-country comparison', 'No multi-region overlapping risk analysis', 'No API access', '“Need to compare across countries? Foundations & NGOs tier unlocks that.”'], cta: 'Coming Soon', enabled: false,
  },
  {
    name: 'Foundations, NGOs & Development Partners',
    price: '$14.99/month',
    description: 'Target programs, monitor field conditions, and back funding decisions with continuous, evidence-based intelligence.',
    target: 'Program officers, M&E leads, grant managers, country directors at foundations, NGOs, and bilateral & multilateral development organizations.',
    unlocked: ['Everything in Government tier', '400 queries per month', 'Multi-region overlap analysis', 'Program-area monitoring', 'Exportable insights for reports and proposals'],
    locked: ['No commercial market volatility or sourcing risk profiles', 'No cross-country private-sector comparisons', 'No API access'], cta: 'Coming Soon', enabled: false,
  },
  {
    name: 'Agribusinesses & Financial Institutions',
    price: '$24.99/month',
    description: 'Assess production stability, market volatility, and regional risk to sharpen sourcing, lending, and investment decisions.',
    target: 'Individual risk analysts, sourcing managers, agri-finance officers, insurance underwriters, investment analysts.',
    unlocked: ['Everything in NGO tier', '800 queries per month', 'Market dynamics and price volatility queries', 'Sourcing region risk profiles', 'Cross-country comparison', 'Confidence framework metadata for due diligence'],
    locked: ['No API access', 'No multi-seat sharing', 'No commercial redistribution of insights', '“Need this for your team? Talk to our partnerships team.”'], cta: 'Coming Soon', enabled: false,
  },
  {
    name: 'Integrated Account',
    price: '$49.99/month',
    description: 'Full cross-sector access for consultants, researchers, and teams working across multiple stakeholder lenses.',
    target: 'Independent consultants, applied researchers, multi-mandate organizations.',
    unlocked: ['All stakeholder lenses combined', 'Unlimited queries under fair use', 'Cross-stakeholder analytical views', 'Priority support', 'Early access to new features and data layers'],
    locked: ['Still no API access', 'Still no multi-seat access'],
    cta: 'Coming Soon',
    enabled: false,
  },
  {
    name: 'Ask ADZA for Institutions',
    subtitle: 'Enterprise Solution',
    price: 'Custom',
    description: "Agricultural intelligence, deployed across your entire organization.",
    target: "When one analyst seat isn't enough; when your ministry, bank, foundation, or agribusiness needs Ask ADZA working across teams, regions, and systems; that's where our institutional partnerships begin.",
    unlocked: ['Organization-wide deployment', 'Cross-team collaboration support', 'Regional and system-level rollout support', 'Partnership onboarding and support'],
    locked: [], cta: 'Talk to our partnerships team', enabled: false, institution: true,
  },
];

export function PricingPage({ user }: { user: User }) {
  const { theme, toggleTheme } = useTheme();
  const goCheckout = () => (window.location.href = '/checkout?plan=Free');

  return <div className="min-h-screen bg-gradient-to-b from-neutral-100 via-neutral-50 to-white px-4 py-8 text-neutral-900 dark:from-[#0f1115] dark:via-[#11141a] dark:to-[#0f1218] dark:text-white md:px-6 lg:px-8 xl:px-10">
    <div className="mx-auto max-w-[1280px]">
      <div className="mb-8 rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-white/5 dark:shadow-none md:p-8">
        <div className="mb-4 flex justify-end">
          <button type="button" onClick={toggleTheme} className={`rounded-lg p-2 ${theme === 'dark' ? 'text-white hover:bg-[#2d2e2f]' : 'text-neutral-900 hover:bg-neutral-100'}`} title="Toggle theme">
            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>
        </div>
        <h1 className="text-3xl font-semibold md:text-5xl">Choose your Ask ADZA plan</h1>
        <p className="mt-3 max-w-4xl text-neutral-600 dark:text-neutral-200">Unlock intelligence based on your role. Paid plans are launching soon. You can start now with Free access.</p>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => <article key={plan.name} className={`rounded-3xl border p-6 md:p-7 ${plan.enabled ? 'border-[#166616]/30 bg-gradient-to-b from-[#eef8ee] to-white dark:from-[#1a2b1f] dark:to-[#12171a]' : 'border-neutral-200 bg-white dark:border-white/15 dark:bg-white/5'} shadow-sm dark:shadow-2xl`}>
          <p className="text-2xl font-semibold">{plan.name}</p>
          {'subtitle' in plan && plan.subtitle && <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{plan.subtitle}</p>}
          <p className="mt-1 text-3xl font-bold">{plan.price}</p>
          <p className="mt-4 text-sm text-neutral-700 dark:text-neutral-200">{plan.description}</p>
          <p className="mt-4 text-sm"><span className="font-semibold">Target User: </span><span className="text-neutral-600 dark:text-neutral-300">{plan.target}</span></p>
          <div className="mt-5">
            <p className="font-semibold">Unlocked</p>
            <ul className="mt-2 space-y-2 text-sm text-neutral-700 dark:text-neutral-200">{plan.unlocked.map((item) => <li key={item} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 text-[#166616] dark:text-[#9eff9c]" />{item}</li>)}</ul>
          </div>
          {!plan.institution && <div className="mt-5">
            <p className="font-semibold">Locked / Upgrade Prompt</p>
            <ul className="mt-2 space-y-2 text-sm text-neutral-600 dark:text-neutral-300">{plan.locked.map((item) => <li key={item} className="flex gap-2">{item}</li>)}</ul>
          </div>}
          <div className="mt-6 space-y-2">
            {plan.institution ? <>
              <Button asChild className="h-12 w-full rounded-[15px] bg-[#166616] text-white hover:bg-[#0f4d0f]"><a href="mailto:contact@opentrace.africa"><Mail className="mr-2 h-4 w-4" />Talk to our partnerships team</a></Button>
              <Button asChild variant="outline" className="h-12 w-full rounded-[15px] border-neutral-300 bg-transparent text-neutral-700 transition-all duration-300 hover:bg-neutral-100 dark:border-white/30 dark:text-neutral-200 dark:hover:bg-white/10"><a href="https://www.askadza.com/enterprise">Learn More</a></Button>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">contact@opentrace.africa</p>
            </> : <Button disabled={!plan.enabled} onClick={plan.enabled ? goCheckout : undefined} className={`h-12 w-full rounded-[15px] ${plan.enabled ? 'bg-[#166616] text-white hover:bg-[#0f4d0f]' : 'cursor-not-allowed bg-neutral-200 text-neutral-500 dark:bg-white/20 dark:text-white'}`}>{plan.enabled ? plan.cta : 'Coming Soon'} {!plan.enabled && <ArrowRight className="ml-2 h-4 w-4" />}</Button>}
          </div>
        </article>)}
      </div>
    </div>
    <BottomUserMenu user={user} />
  </div>;
}
