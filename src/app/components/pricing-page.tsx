import { ArrowRight, Check, Lock, Mail } from 'lucide-react';
import { Button } from './ui/button';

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
    name: 'Integrated Account / Ask ADZA for Institutions',
    price: '$49.99/month / Custom',
    description: 'Full cross-sector access for consultants, researchers, and teams working across multiple stakeholder lenses. Agricultural intelligence, deployed across your entire organization.',
    target: 'Independent consultants, applied researchers, multi-mandate organizations, ministries, banks, foundations, and agribusiness teams.',
    unlocked: ['All stakeholder lenses combined', 'Unlimited queries under fair use', 'Cross-stakeholder analytical views', 'Priority support', 'Early access to new features and data layers'],
    locked: ['Still no API access', 'Still no multi-seat access'], cta: 'Contact Sales', enabled: false, institution: true,
  },
];

export function PricingPage() {
  const goCheckout = () => (window.location.href = '/checkout?plan=Free');

  return <div className="min-h-screen bg-gradient-to-b from-[#0f1115] via-[#11141a] to-[#0f1218] px-4 py-8 md:px-8">
    <div className="mx-auto max-w-[1400px]">
      <div className="mb-8 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl md:p-8">
        <h1 className="text-3xl font-semibold text-white md:text-5xl">Choose your Ask ADZA plan</h1>
        <p className="mt-3 max-w-4xl text-neutral-200">Unlock intelligence based on your role. Paid plans are launching soon. You can start now with Free access.</p>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => <article key={plan.name} className={`rounded-3xl border p-6 md:p-7 ${plan.enabled ? 'border-[#72d86f]/40 bg-gradient-to-b from-[#1a2b1f] to-[#12171a]' : 'border-white/15 bg-white/5'} text-white shadow-2xl`}>
          <p className="text-2xl font-semibold">{plan.name}</p>
          <p className="mt-1 text-3xl font-bold">{plan.price}</p>
          <p className="mt-4 text-sm text-neutral-200">{plan.description}</p>
          <p className="mt-4 text-sm"><span className="font-semibold text-white">Target User: </span><span className="text-neutral-300">{plan.target}</span></p>
          <div className="mt-5">
            <p className="font-semibold">Unlocked</p>
            <ul className="mt-2 space-y-2 text-sm text-neutral-200">{plan.unlocked.map((item) => <li key={item} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 text-[#9eff9c]" />{item}</li>)}</ul>
          </div>
          <div className="mt-5">
            <p className="font-semibold">Locked / Upgrade Prompt</p>
            <ul className="mt-2 space-y-2 text-sm text-neutral-300">{plan.locked.map((item) => <li key={item} className="flex gap-2"><Lock className="mt-0.5 h-4 w-4 text-neutral-400" />{item}</li>)}</ul>
          </div>
          <div className="mt-6 space-y-2">
            {plan.institution ? <>
              <Button asChild className="w-full h-12 rounded-full bg-white text-black hover:bg-white/90"><a href="mailto:contact@opentrace.africa"><Mail className="mr-2 h-4 w-4" />Contact Sales</a></Button>
              <Button asChild variant="outline" className="w-full h-12 rounded-full border-white/30 bg-transparent text-white hover:bg-white/10"><a href="mailto:contact@opentrace.africa">Learn More</a></Button>
              <p className="text-xs text-neutral-400">contact@opentrace.africa</p>
            </> : <Button disabled={!plan.enabled} onClick={plan.enabled ? goCheckout : undefined} className={`w-full h-12 rounded-full ${plan.enabled ? 'bg-white text-black hover:bg-white/90' : 'bg-white/20 text-white cursor-not-allowed'}`}>{plan.enabled ? plan.cta : 'Coming Soon'} {!plan.enabled && <ArrowRight className="ml-2 h-4 w-4" />}</Button>}
          </div>
        </article>)}
      </div>
    </div>
  </div>;
}
