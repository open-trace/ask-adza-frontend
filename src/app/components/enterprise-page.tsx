import { useEffect, useState } from 'react';
import { useTheme } from './theme-provider';
import { Button } from './ui/button';
import {
  Building2,
  Handshake,
  Landmark,
  Menu,
  Network,
  ShieldCheck,
  Users,
  X,
  Globe2,
  Database,
  BarChart3,
  LifeBuoy,
  ArrowRight,
  Moon,
  Sun,
} from 'lucide-react';

const navItems = [
  { label: 'Overview', href: '#overview' },
  { label: 'Who It’s For', href: '#who-its-for' },
  { label: 'What’s Included', href: '#whats-included' },
  { label: 'Public-Interest Access', href: '#public-interest' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Contact', href: '#contact' },
];

const whoItsForCards = [
  {
    title: 'Governments & Public Institutions',
    description:
      'Standardising agricultural intelligence across departments, agencies, and planning cycles.',
    icon: Landmark,
  },
  {
    title: 'Banks, Insurers & Agribusinesses',
    description:
      'Embedding production, climate, and market risk into lending, underwriting, and sourcing decisions.',
    icon: Building2,
  },
  {
    title: 'Foundations & Development Partners',
    description:
      'Equipping country teams and program units with a shared evidence base across portfolios.',
    icon: Handshake,
  },
  {
    title: 'Research & Data Organisations',
    description:
      'Integrating OpenTrace intelligence directly into their own platforms and workflows.',
    icon: Network,
  },
];

const includedCards = [
  {
    title: 'Multi-seat Access',
    description:
      'Provision and manage accounts for your whole team under one agreement.',
    icon: Users,
  },
  {
    title: 'Cross-country & Cross-sector Intelligence',
    description:
      'Compare regions, markets, and indicators across the continent, not one country at a time.',
    icon: Globe2,
  },
  {
    title: 'API & Data Integration',
    description:
      'Pull Ask ADZA intelligence directly into your dashboards, models, and internal systems.',
    icon: Database,
  },
  {
    title: 'Higher-volume Querying',
    description:
      'Usage tiers built for institutional workloads, not individual limits.',
    icon: BarChart3,
  },
  {
    title: 'ADZA Confidence Framework at Depth',
    description:
      'Full transparency on the reliability behind every insight, for evidence you can stand behind.',
    icon: ShieldCheck,
  },
  {
    title: 'Dedicated Partnership Support',
    description:
      'A direct line to our team for onboarding, data-use agreements, and ongoing collaboration.',
    icon: LifeBuoy,
  },
];

export function EnterprisePage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (!mobileOpen) return;
    const closeMenu = () => setMobileOpen(false);
    window.addEventListener('resize', closeMenu);
    return () => window.removeEventListener('resize', closeMenu);
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-[#f5f8f5] text-neutral-900 transition-colors duration-300 dark:bg-[#0f1211] dark:text-neutral-100" id="overview">
      <header className="sticky top-0 z-40 border-b border-[#dce9dc] bg-white/90 backdrop-blur transition-colors duration-300 dark:border-white/10 dark:bg-[#121614]/90">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <a href="/" className="flex items-center gap-3">
            <img src="/OpenTrace-Favicon.png" alt="Ask ADZA" className="h-9 w-9" />
            <div>
              <p className="text-lg leading-none">Ask ADZA</p>
              <p className="text-xs text-neutral-500">By OpenTrace Africa</p>
            </div>
          </a>

          <nav className="hidden items-center gap-5 lg:flex">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm text-neutral-700 transition hover:text-[#166616] dark:text-neutral-200 dark:hover:text-[#8fe38f]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-[#dce9dc] bg-white p-2.5 text-neutral-700 transition-all duration-300 hover:border-[#b9d5b9] hover:bg-[#eef6ee] hover:text-[#166616] dark:border-white/15 dark:bg-white/5 dark:text-neutral-200 dark:hover:border-[#5dbd5d]/60 dark:hover:bg-[#173119]"
              aria-label="Toggle theme"
              title="Toggle theme"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <a href="mailto:contact@opentrace.africa" className="hidden lg:block">
              <Button className="h-12 rounded-[15px] bg-[#166616] px-5 text-white transition-all duration-300 hover:bg-[#125212]">
                Talk to our partnerships team
              </Button>
            </a>
            <button
              className="rounded-xl border border-[#dce9dc] p-2 transition-colors dark:border-white/15 dark:bg-white/5 lg:hidden"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#dce9dc] bg-white px-4 py-4 dark:border-white/10 dark:bg-[#121614] lg:hidden sm:px-6">
            <nav className="flex flex-col gap-3">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-11 items-center justify-between rounded-xl border border-[#dce9dc] px-3 text-sm text-neutral-700 transition-all duration-300 hover:bg-[#eef6ee] hover:text-[#166616] dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/10"
              >
                <span>{theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}</span>
                {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </button>
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-2 py-1 text-neutral-700 hover:bg-[#eef6ee] hover:text-[#166616] dark:text-neutral-100 dark:hover:bg-[#1b2b1f] dark:hover:text-[#9ae59a]"
                >
                  {item.label}
                </a>
              ))}
              <a href="mailto:contact@opentrace.africa" className="pt-1">
                <Button className="w-full h-12 rounded-[15px] bg-[#166616] text-white transition-all duration-300 hover:bg-[#125212]">
                  Talk to our partnerships team
                </Button>
              </a>
            </nav>
          </div>
        )}
      </header>

      <main>
        <section className="mx-auto grid max-w-[1280px] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-24">
          <div className="space-y-6">
            <p className="inline-flex rounded-[15px] bg-[#e6f3e6] px-4 py-1 text-sm font-medium text-[#166616] dark:bg-[#16321c] dark:text-[#9ae59a]">Ask ADZA for Institutions</p>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl capitalize">
              Agricultural intelligence, deployed across your entire organisation.
            </h1>
            <p className="max-w-2xl text-lg text-neutral-650 dark:text-neutral-300">
              When one analyst seat isn't enough, when your ministry, bank, foundation, or agribusiness needs Ask ADZA working across teams, regions, and systems; that's where our institutional partnerships begin.
            </p>
            <a href="mailto:contact@opentrace.africa" className="inline-block">
              <Button className="h-12 rounded-[15px] bg-[#166616] px-6 text-white transition-all duration-300 hover:bg-[#125212]">
                Talk to our partnerships team <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </a>
          </div>
          <div className="relative">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f4d0f] via-[#166616] to-[#80c980] p-7 shadow-xl">
              <div className="absolute -left-10 top-12 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
              <div className="absolute -right-10 bottom-8 h-36 w-36 rounded-full bg-[#d8ffd8]/30 blur-2xl" />
              <div className="space-y-4 rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
                <div className="h-2 w-32 rounded-full bg-white/60" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/15 p-4">
                    <p className="text-xs text-white/75">Climate Signals</p>
                    <p className="text-2xl font-semibold text-white">24</p>
                  </div>
                  <div className="rounded-xl bg-white/15 p-4">
                    <p className="text-xs text-white/75">Countries Tracked</p>
                    <p className="text-2xl font-semibold text-white">54</p>
                  </div>
                </div>
                <div className="rounded-xl bg-white/15 p-4">
                  <p className="mb-2 text-xs text-white/75">Intelligence Coverage</p>
                  <div className="h-2 rounded-full bg-white/25">
                    <div className="h-full w-4/5 rounded-full bg-[#bdf5bd]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="who-its-for" className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold tracking-tight uppercase">Built for organisations that decide at scale</h2>
          <p className="mt-3 max-w-3xl text-neutral-600 dark:text-neutral-300">Self-serve plans are designed for individuals. Institutional access is designed for the teams, mandates, and systems behind them.</p>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {whoItsForCards.map((card) => (
              <article key={card.title} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-[#e2ece2] dark:bg-[#1e1f20] dark:ring-neutral-800">
                <card.icon className="h-6 w-6 text-[#166616]" />
                <h3 className="mt-4 text-xl font-semibold dark:text-neutral-100">{card.title}</h3>
                <p className="mt-2 text-neutral-600 dark:text-neutral-300">{card.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="whats-included" className="bg-white py-14 dark:bg-[#141816]">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-semibold tracking-tight uppercase">What institutional access unlocks</h2>
            <p className="mt-3 max-w-3xl text-neutral-600 dark:text-neutral-300">Everything in our individual plans, plus the capabilities organisations actually need to operate at scale.</p>
            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {includedCards.map((card) => (
                <article key={card.title} className="rounded-2xl bg-[#f7fbf7] p-6 shadow-sm ring-1 ring-[#e2ece2] dark:bg-[#26272b] dark:ring-neutral-700">
                  <card.icon className="h-6 w-6 text-[#166616]" />
                  <h3 className="mt-4 text-lg font-semibold dark:text-neutral-100">{card.title}</h3>
                  <p className="mt-2 text-neutral-600 dark:text-neutral-300">{card.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="public-interest" className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-r from-[#1b5f1b] to-[#268126] p-8 text-white shadow-lg lg:p-12">
            <h2 className="text-3xl font-semibold tracking-tight uppercase">Sponsored & public-interest access</h2>
            <p className="mt-4 max-w-4xl text-white/90">
              Not every institution that needs agricultural intelligence can pay commercial rates for it. Through our development and public-interest programs, qualifying ministries, cooperatives, and community organisations can access Ask ADZA under sponsored or underwritten arrangements; so the people closest to the ground are never priced out of the intelligence that affects them.
            </p>
          </div>
        </section>

        <section id="how-it-works" className="bg-white py-14 dark:bg-[#101513]">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-semibold tracking-tight uppercase">A partnership, not a checkout</h2>
            <p className="mt-3 max-w-3xl text-neutral-600 dark:text-neutral-300">Institutional access is shaped around your data, your teams, and your goals; so it starts with a conversation, not a payment form.</p>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                ['1', 'Tell Us What You Need.', "Reach out and tell us about your organisation and how you'd use Ask ADZA."],
                ['2', 'We Design the Right Access.', 'Seats, integrations, data-use terms, and any contribution arrangements; structured to fit.'],
                ['3', 'You Deploy With Support.', 'Onboarding, training, and a partnership team that stays with you.'],
              ].map(([num, title, desc]) => (
                <article key={num} className="rounded-2xl border border-[#e2ece2] bg-[#f8fbf8] p-6 dark:border-neutral-700 dark:bg-[#1e1f20]">
                  <p className="text-sm font-semibold text-[#166616]">Step {num}</p>
                  <h3 className="mt-2 text-xl font-semibold dark:text-neutral-100">{title}</h3>
                  <p className="mt-2 text-neutral-600 dark:text-neutral-300">{desc}</p>
                </article>
              ))}
            </div>
            <a href="mailto:contact@opentrace.africa" className="mt-8 inline-block">
              <Button className="h-12 rounded-[15px] bg-[#166616] px-6 text-white transition-all duration-300 hover:bg-[#125212]">
                Start the conversation <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </a>
          </div>
        </section>

        <section id="contact" className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#0f3f0f] p-8 text-white shadow-lg lg:flex lg:items-center lg:justify-between lg:p-12">
            <div>
              <h2 className="max-w-3xl text-3xl font-semibold tracking-tight capitalize">Africa's agricultural intelligence layer; built for the institutions shaping its future.</h2>
              <p className="mt-4 max-w-2xl text-white/85">OpenTrace turns fragmented data across climate, markets, and production into validated, decision-ready intelligence. Bring it to your organisation.</p>
            </div>
            <a href="mailto:contact@opentrace.africa" className="mt-6 inline-block lg:mt-0">
              <Button className="h-12 rounded-[15px] bg-white px-6 text-[#166616] transition-all duration-300 hover:bg-[#e8f5e8]">
                Talk to our partnerships team <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#dce9dc] bg-white transition-colors duration-300 dark:border-white/10 dark:bg-[#121614]">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-4 py-8 text-sm text-neutral-600 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-2">
            <img src="/OpenTrace-Favicon.png" alt="OpenTrace" className="h-7 w-7" />
            <span>OpenTrace / Ask ADZA</span>
          </div>
          <a href="mailto:contact@opentrace.africa" className="text-[#166616] hover:underline">contact@opentrace.africa</a>
        </div>
      </footer>
    </div>
  );
}
