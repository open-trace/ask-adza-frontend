import { Button } from './ui/button';

const plans = [
  { name: 'Free', price: '$0', cta: 'Start free', enabled: true, description: "Try Ask ADZA; explore Africa's agricultural intelligence with a handful of questions a month, no commitment." },
  { name: 'Farmers, Cooperatives & Communities', price: '$2.99/month', cta: 'Coming soon', enabled: false, description: 'Track rainfall, local yields, and market prices for your crops in plain language.' },
  { name: 'Government & Public Institutions', price: '$9.99/month', cta: 'Coming soon', enabled: false, description: 'Explore production, climate, and food security patterns across regions without waiting months for fragmented reports.' },
  { name: 'Foundations, NGOs & Development Partners', price: '$14.99/month', cta: 'Coming soon', enabled: false, description: 'Target programs, monitor field conditions, and back funding decisions with continuous, evidence-based intelligence.' },
  { name: 'Agribusinesses & Financial Institutions', price: '$24.99/month', cta: 'Coming soon', enabled: false, description: 'Assess production stability, market volatility, and regional risk to sharpen sourcing, lending, and investment decisions.' },
  { name: 'Ask ADZA for Institutions', subtitle: 'Enterprise Solution', price: 'Custom', cta: 'Contact sales', enabled: true, enterprise: true, description: 'Agricultural intelligence, deployed across your entire organization.' },
];

export function PricingPage() {
  const goCheckout = () => { window.location.href = '/checkout?plan=Free'; };

  return <div className="min-h-screen bg-neutral-50 dark:bg-[#101111] px-4 py-10 md:px-8">
    <div className="mx-auto max-w-7xl">
      <h1 className="text-3xl md:text-4xl font-semibold text-neutral-900 dark:text-white">Choose your Ask ADZA plan</h1>
      <p className="mt-3 text-neutral-600 dark:text-neutral-300">Select the access level that fits how you use agricultural intelligence.</p>
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {plans.map((plan) => <div key={plan.name} className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#18191a] p-5 shadow-sm">
          <p className="text-xl font-semibold text-neutral-900 dark:text-white">{plan.name}</p>
          {plan.subtitle && <p className="text-xs mt-1 text-neutral-500">{plan.subtitle}</p>}
          <p className="mt-2 text-[#166616] text-2xl font-semibold">{plan.price}</p>
          <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">{plan.description}</p>
          <div className="mt-5">
            {plan.enterprise ? <Button asChild className="w-full bg-[#166616] hover:bg-[#115411]"><a href="mailto:contact@opentrace.africa">Contact sales</a></Button> : <Button onClick={plan.enabled ? goCheckout : undefined} disabled={!plan.enabled} className="w-full bg-[#166616] hover:bg-[#115411] disabled:opacity-60">{plan.cta}</Button>}
          </div>
        </div>)}
      </div>
    </div>
  </div>;
}
