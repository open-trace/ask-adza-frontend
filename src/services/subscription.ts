import apiClient from './api';
import type {
  BillingFrequency,
  CurrentSubscription,
  SubscriptionActiveResponse,
  LocalPrice,
  SubscriptionPlan,
  SubscriptionSelectResponse,
} from './types';

type RawLocalPrice = {
  amount?: number | string;
  currency?: string;
  isEstimate?: boolean;
} | null;

type RawBillingOption = {
  frequency?: BillingFrequency | string;
  billingFrequency?: BillingFrequency | string;
  interval?: BillingFrequency | string;
  price?: number | string;
  amount?: number | string;
  localPrice?: RawLocalPrice;
  localEquivalentMonthlyPrice?: RawLocalPrice;
};

type RawSubscriptionPlan = {
  id?: string;
  _id?: string;
  planType?: string;
  name?: string;
  description?: string;
  price?: number | string;
  amount?: number | string;
  monthlyPrice?: number | string;
  quarterlyPrice?: number | string;
  yearlyPrice?: number | string;
  priceCents?: number | string;
  prices?: Partial<Record<BillingFrequency, number | string>>;
  pricing?: Partial<Record<BillingFrequency, number | string>>;
  currency?: string;
  localPrice?: RawLocalPrice;
  localPricing?: { requestedCurrency?: string; available?: boolean; isEstimate?: boolean; reason?: string | null };
  billingOptions?: RawBillingOption[];
  interval?: 'month' | 'year' | string;
  features?: string[];
  queryLimit?: number | null;
  queriesPerMonth?: number | null;
};

const parseNumericPrice = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const normalizeBillingFrequencyKey = (value: unknown): BillingFrequency | null => {
  if (typeof value !== 'string') return null;
  const normalized = value.toLowerCase();
  return normalized === 'monthly' || normalized === 'quarterly' || normalized === 'yearly' ? normalized : null;
};

const normalizeLocalPrice = (value: RawLocalPrice): LocalPrice | null => {
  if (!value) return null;
  const amount = parseNumericPrice(value.amount);
  if (amount === null || !value.currency) return null;
  return { amount, currency: value.currency.toUpperCase(), isEstimate: value.isEstimate };
};

const normalizeBillingOptionsByFrequency = (plan: RawSubscriptionPlan): Partial<Record<BillingFrequency, RawBillingOption>> => {
  const options: Partial<Record<BillingFrequency, RawBillingOption>> = {};
  plan.billingOptions?.forEach((option) => {
    const frequency = normalizeBillingFrequencyKey(option.frequency ?? option.billingFrequency ?? option.interval);
    if (frequency) options[frequency] = option;
  });
  return options;
};

const normalizePriceMap = (plan: RawSubscriptionPlan): Partial<Record<BillingFrequency, number>> => {
  const priceSources = { ...plan.prices, ...plan.pricing } as Partial<Record<BillingFrequency, unknown>>;
  const billingOptions = normalizeBillingOptionsByFrequency(plan);
  const monthly = parseNumericPrice(priceSources.monthly ?? billingOptions.monthly?.price ?? billingOptions.monthly?.amount ?? plan.monthlyPrice ?? plan.price ?? plan.amount);
  const quarterly = parseNumericPrice(priceSources.quarterly ?? billingOptions.quarterly?.price ?? billingOptions.quarterly?.amount ?? plan.quarterlyPrice);
  const yearly = parseNumericPrice(priceSources.yearly ?? billingOptions.yearly?.price ?? billingOptions.yearly?.amount ?? plan.yearlyPrice);
  return {
    ...(monthly !== null ? { monthly } : {}),
    ...(quarterly !== null ? { quarterly } : {}),
    ...(yearly !== null ? { yearly } : {}),
  };
};

const normalizeLocalPriceMap = (plan: RawSubscriptionPlan): Partial<Record<BillingFrequency, LocalPrice | null>> => {
  const billingOptions = normalizeBillingOptionsByFrequency(plan);
  return {
    monthly: normalizeLocalPrice(billingOptions.monthly?.localPrice ?? plan.localPrice ?? null),
    quarterly: normalizeLocalPrice(billingOptions.quarterly?.localPrice ?? null),
    yearly: normalizeLocalPrice(billingOptions.yearly?.localPrice ?? null),
  };
};

const normalizeLocalMonthlyEquivalentMap = (plan: RawSubscriptionPlan): Partial<Record<BillingFrequency, LocalPrice | null>> => {
  const billingOptions = normalizeBillingOptionsByFrequency(plan);
  return {
    monthly: normalizeLocalPrice(billingOptions.monthly?.localEquivalentMonthlyPrice ?? billingOptions.monthly?.localPrice ?? plan.localPrice ?? null),
    quarterly: normalizeLocalPrice(billingOptions.quarterly?.localEquivalentMonthlyPrice ?? null),
    yearly: normalizeLocalPrice(billingOptions.yearly?.localEquivalentMonthlyPrice ?? null),
  };
};

const normalizePlan = (plan: RawSubscriptionPlan, index: number): SubscriptionPlan => {
  const currency = (plan.currency || 'USD').toUpperCase();
  const planType = String(plan.planType || plan.name || `plan_${index + 1}`);
  const id = String(plan.id || plan._id || planType || `plan_${index + 1}`);
  const priceCents = parseNumericPrice(plan.priceCents);
  const prices = normalizePriceMap(plan);
  const resolvedPrice = priceCents !== null ? priceCents / 100 : prices.monthly ?? null;
  const localPrices = normalizeLocalPriceMap(plan);
  const localEquivalentMonthlyPrices = normalizeLocalMonthlyEquivalentMap(plan);

  return {
    id,
    planType,
    name: String(plan.name || plan.planType || 'Subscription Plan'),
    description: String(plan.description || ''),
    price: resolvedPrice,
    currency,
    interval: plan.interval,
    features: plan.features,
    prices,
    pricing: prices,
    localPrice: localPrices.monthly ?? null,
    localPrices,
    localEquivalentMonthlyPrices,
    localPricing: plan.localPricing,
    queryLimit: plan.queryLimit,
    queriesPerMonth: plan.queriesPerMonth,
  };
};

const unwrapPlans = (data: unknown): RawSubscriptionPlan[] => {
  if (Array.isArray(data)) return data as RawSubscriptionPlan[];
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    if (Array.isArray(record.plans)) return record.plans as RawSubscriptionPlan[];
    if (Array.isArray(record.data)) return record.data as RawSubscriptionPlan[];
  }
  return [];
};

export const getSubscriptionPlans = async (currency = 'USD'): Promise<SubscriptionPlan[]> => {
  const response = await apiClient.get<unknown>('/subscriptions/plans', { params: { currency } });
  return unwrapPlans(response.data).map(normalizePlan);
};

export const selectSubscription = async (planType: string, billingFrequency: BillingFrequency = 'monthly'): Promise<SubscriptionSelectResponse> => {
  const response = await apiClient.post<SubscriptionSelectResponse>('/subscriptions/select', { planType, billingFrequency });
  return response.data;
};

export const getCurrentSubscription = async (): Promise<CurrentSubscription> => {
  const response = await apiClient.get<CurrentSubscription>('/subscriptions/current');
  return response.data;
};

export const isSubscriptionActive = async (): Promise<SubscriptionActiveResponse> => {
  const response = await apiClient.get<SubscriptionActiveResponse>('/subscriptions/is-active');
  return response.data;
};
