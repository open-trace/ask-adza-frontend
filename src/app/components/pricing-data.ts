export type BillingFrequency = 'monthly' | 'quarterly' | 'yearly';
export type PlanType = 'Free' | 'Farmers' | 'Government' | 'Research' | 'NGOs' | 'Agribusinesses' | 'Integrated';

export const BILLING_FREQUENCIES: Array<{ value: BillingFrequency; label: string; note: string }> = [
  { value: 'monthly', label: 'Monthly', note: 'Standard monthly billing' },
  { value: 'quarterly', label: 'Quarterly', note: 'Save 10%' },
  { value: 'yearly', label: 'Yearly', note: 'Pay 10 months, get 12' },
];

export const PLAN_ORDER: PlanType[] = ['Free', 'Farmers', 'Government', 'Research' , 'NGOs', 'Agribusinesses', 'Integrated'];

export const PLAN_CONTENT: Record<PlanType, {
  displayName: string;
  description: string;
  target: string;
  unlocked: string[];
  locked: string[];
  queriesPerMonth: number | null;
  pricing: Record<BillingFrequency, number>;
}> = {
  Free: {
    displayName: 'Free',
    description: "Try Ask ADZA; explore Africa's agricultural intelligence with a handful of questions a month, no commitment.",
    target: 'Curious users, casual explorers, prospective subscribers, journalists, students.',
    unlocked: ['5 usage credits per month', 'One country at a time', 'Top-line insights only', 'Generic stakeholder-agnostic experience', 'Email sign-up required'],
    locked: ['No cross-country comparison', 'No historical trend analysis', 'No exports or downloads', 'No stakeholder-specific lens', '“See how this question plays out across regions — upgrade to compare.”'],
    queriesPerMonth: 5,
    pricing: { monthly: 0, quarterly: 0, yearly: 0 },
  },
  Farmers: {
    displayName: 'Farmers, Cooperatives & Communities',
    description: 'Track rainfall, local yields, and market prices for your crops in plain language.',
    target: 'Smallholder farmers, cooperative members, lead farmers, community organizers, extension agents working at the grassroots level.',
    unlocked: ['50 usage credits per month', 'Localized regional and district-level insights', 'Crop-specific queries: yield, rainfall, price', 'Mobile-friendly simplified outputs', 'Plain-language responses'],
    locked: ['No multi-country comparison', 'No institutional-grade analysis', 'No data exports beyond personal use'],
    queriesPerMonth: 50,
    pricing: { monthly: 2.99, quarterly: 8.07, yearly: 29.90 },
  },
  Government: {
    displayName: 'Government & Public Institutions',
    description: 'Explore production, climate, and food security patterns across regions without waiting months for fragmented reports.',
    target: 'Individual policy analysts, planning officers, M&E staff, ministry researchers.',
    unlocked: ['National and sub-national queries', 'Historical trend comparisons', 'Climate, production, food security indicators', 'ACF Confidence Framework source attribution'],
    locked: ['No cross-country comparison', 'No multi-region overlapping risk analysis', 'No API access', '“Need to compare across countries? Foundations & NGOs tier unlocks that.”'],
    queriesPerMonth: 200,
    pricing: { monthly: 9.99, quarterly: 26.97, yearly: 99.90 },
  },
  Research: {
    displayName: 'Research & Academia',
    description: 'Dig into Africa\'s agricultural data with full methodological transparency - for papers, theses, teaching and policy research you can stand behind.',
    target: 'Academic researchers, PhD candidates, postdocs, university faculty, think tank analysts, and policy research institutes.',
    unlocked: ['300 usage credits per month', 'Full historical depth across all indicators', 'Citation-ready source attribution with dataset identifiers', 'Raw data exports (CSV, GeoJSON)', 'Cross-country comparison', 'ADZA Confidence Framework at full depth', 'Methodology trail for reproducibility'],
    locked: ['No commercial market volatility or sourcing risk profiles', 'No multi-seat institutional licensing', 'No API access', '"Running a research consortium or multi-university project? Talk to your partnerships team."'],
    queriesPerMonth: 300,
    pricing: { monthly: 12.99, quarterly: 35.07, yearly: 129.00 },
  },
  NGOs: {
    displayName: 'Foundations, NGOs & Development Partners',
    description: 'Target programs, monitor field conditions, and back funding decisions with continuous, evidence-based intelligence.',
    target: 'Program officers, M&E leads, grant managers, country directors at foundations, NGOs, and bilateral & multilateral development organizations.',
    unlocked: ['Everything in Government tier', 'Multi-region overlap analysis: climate × nutrition × market risk', 'Program-area monitoring', 'Exportable insights for reports and proposals'],
    locked: ['No commercial market volatility or sourcing risk profiles', 'No cross-country private-sector comparisons', 'No API access'],
    queriesPerMonth: 400,
    pricing: { monthly: 14.99, quarterly: 40.47, yearly: 149.90 },
  },
  Agribusinesses: {
    displayName: 'Agribusinesses & Financial Institutions',
    description: 'Assess production stability, market volatility, and regional risk to sharpen sourcing, lending, and investment decisions.',
    target: 'Individual risk analysts, sourcing managers, agri-finance officers, insurance underwriters, investment analysts.',
    unlocked: ['Everything in NGO tier', 'Market dynamics and price volatility queries', 'Sourcing region risk profiles', 'Cross-country comparison', 'Confidence framework metadata for due diligence'],
    locked: ['No API access', 'No multi-seat sharing', 'No commercial redistribution of insights', '“Need this for your team? Talk to our partnerships team.”'],
    queriesPerMonth: 800,
    pricing: { monthly: 24.99, quarterly: 67.47, yearly: 249.90 },
  },
  Integrated: {
    displayName: 'Integrated Account',
    description: 'Full cross-sector access for consultants, researchers, and teams working across multiple stakeholder lenses.',
    target: 'Independent consultants, applied researchers, multi-mandate organizations.',
    unlocked: ['All stakeholder lenses combined', 'Unlimited usage under fair use', 'Cross-stakeholder analytical views', 'Priority support', 'Early access to new features and data layers'],
    locked: ['Still no API access', 'Still no multi-seat access'],
    queriesPerMonth: null,
    pricing: { monthly: 39.99, quarterly: 107.97, yearly: 399.90 },
  },
};

export const ENTERPRISE_CONTENT = {
  name: 'Ask ADZA for Institutions',
  subtitle: 'Enterprise Solution',
  price: 'Custom',
  description: 'Agricultural intelligence, deployed across your entire organization.',
  target: "When one analyst seat isn't enough; when your ministry, bank, foundation, or agribusiness needs Ask ADZA working across teams, regions, and systems; that's where our institutional partnerships begin.",
  unlocked: ['Organization-wide deployment', 'Cross-team collaboration support', 'Regional and system-level rollout support', 'Partnership onboarding and support'],
};


export const COUNTRY_CURRENCY_MAP: Record<string, string> = {
  'ghana': 'GHS',
  'kenya': 'KES',
  'nigeria': 'NGN',
  'south africa': 'ZAR',
  'uganda': 'UGX',
  'tanzania': 'TZS',
  'benin': 'XOF',
  'burkina faso': 'XOF',
  'côte d’ivoire': 'XOF',
  "cote d'ivoire": 'XOF',
  'guinea-bissau': 'XOF',
  'mali': 'XOF',
  'niger': 'XOF',
  'senegal': 'XOF',
  'togo': 'XOF',
  'cameroon': 'XAF',
  'central african republic': 'XAF',
  'chad': 'XAF',
  'congo': 'XAF',
  'equatorial guinea': 'XAF',
  'gabon': 'XAF',
};

export const getCurrencyForCountry = (country?: string | null): string => {
  if (!country) return 'USD';
  return COUNTRY_CURRENCY_MAP[country.trim().toLowerCase()] ?? 'USD';
};

export const isPlanType = (value: string | null | undefined): value is PlanType =>
  Boolean(value && PLAN_ORDER.includes(value as PlanType));

export const formatCurrency = (value?: number | null) =>
  typeof value === 'number' && Number.isFinite(value) ? `$${value.toFixed(2)}` : 'Custom';

export const formatLocalCurrency = (amount?: number | null, currency?: string) => {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || !currency) return null;

  const code = currency.toUpperCase();
  const formattedAmount = amount.toLocaleString(undefined, { maximumFractionDigits: amount >= 100 ? 0 : 2 });
  const symbolMap: Record<string, string> = { NGN: '₦', KES: 'KSh ', GHS: 'GH₵', ZAR: 'R', UGX: 'USh ', TZS: 'TSh ', XOF: 'CFA ', XAF: 'FCFA ' };

  if (symbolMap[code]) return `${symbolMap[code]}${formattedAmount} ${code}`;

  try {
    const formatted = new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: code,
      maximumFractionDigits: amount >= 100 ? 0 : 2,
    }).format(amount);
    return formatted.toUpperCase().includes(code) ? formatted : `${formatted} ${code}`;
  } catch {
    return `${code} ${formattedAmount}`;
  }
};

export const formatUsageSummary = (usage?: { usagePercent?: number; remainingPercent?: number; isUnlimited?: boolean; usageCreditsUsed?: number; usageCreditsLimit?: number } | null) => {
  if (usage?.isUnlimited) return 'Unlimited usage • Fair use applies';
  const used = typeof usage?.usagePercent === 'number' && Number.isFinite(usage.usagePercent) ? Math.min(usage.usagePercent, 100) : null;
  const remaining = typeof usage?.remainingPercent === 'number' && Number.isFinite(usage.remainingPercent) ? Math.max(usage.remainingPercent, 0) : null;
  
  if (typeof usage?.usageCreditsUsed === 'number' && typeof usage?.usageCreditsLimit === 'number' && usage.usageCreditsUsed >= usage.usageCreditsLimit) {
     return '100% used • 0% remaining';
  }

  if (used !== null && remaining !== null) return `${Math.round(used)}% used • ${Math.round(remaining)}% remaining`;
  if (used !== null) return `${Math.round(used)}% used`;
  if (remaining !== null) return `${Math.round(remaining)}% remaining`;
  return 'Usage details unavailable';
};

export const getMonthlyEquivalent = (price: number, frequency: BillingFrequency) => {
  if (frequency === 'quarterly') return price / 3;
  if (frequency === 'yearly') return price / 12;
  return price;
};

export const formatQueryLimit = (limit?: number | null) =>
  limit == null ? 'Unlimited usage · Fair use applies' : `${limit.toLocaleString()} usage credits/month`;

export const COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Antigua and Barbuda', 'Argentina', 'Armenia', 'Australia', 'Austria',
  'Azerbaijan', 'Bahamas', 'Bahrain', 'Bangladesh', 'Barbados', 'Belarus', 'Belgium', 'Belize', 'Benin', 'Bhutan',
  'Bolivia', 'Bosnia and Herzegovina', 'Botswana', 'Brazil', 'Brunei', 'Bulgaria', 'Burkina Faso', 'Burundi', 'Cabo Verde', 'Cambodia',
  'Cameroon', 'Canada', 'Central African Republic', 'Chad', 'Chile', 'China', 'Colombia', 'Comoros', 'Congo', 'Costa Rica',
  "Côte d’Ivoire", 'Croatia', 'Cuba', 'Cyprus', 'Czechia', 'Democratic Republic of the Congo', 'Denmark', 'Djibouti', 'Dominica', 'Dominican Republic',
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

export const ROLE_OPTIONS = ['Farmer', 'Cooperative Leader', 'Extension Agent', 'Policy Analyst', 'Government Official', 'NGO / Development Practitioner', 'Researcher / Academic', 'Agribusiness Professional', 'Financial / Investment Analyst', 'Consultant', 'Student', 'Journalist / Media Professional', 'Technology / Data Professional', 'Other'];
