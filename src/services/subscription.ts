import apiClient from './api';
import type {
  BillingFrequency,
  CurrentSubscription,
  SubscriptionActiveResponse,
  SubscriptionPlan,
  SubscriptionSelectResponse,
} from './types';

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

const normalizePriceMap = (plan: RawSubscriptionPlan): Partial<Record<BillingFrequency, number>> => {
  const priceSources = { ...plan.prices, ...plan.pricing } as Partial<Record<BillingFrequency, unknown>>;
  const monthly = parseNumericPrice(priceSources.monthly ?? plan.monthlyPrice ?? plan.price ?? plan.amount);
  const quarterly = parseNumericPrice(priceSources.quarterly ?? plan.quarterlyPrice);
  const yearly = parseNumericPrice(priceSources.yearly ?? plan.yearlyPrice);
  return {
    ...(monthly !== null ? { monthly } : {}),
    ...(quarterly !== null ? { quarterly } : {}),
    ...(yearly !== null ? { yearly } : {}),
  };
};

const normalizePlan = (plan: RawSubscriptionPlan, index: number): SubscriptionPlan => {
  const currency = (plan.currency || 'USD').toUpperCase();
  const planType = String(plan.planType || plan.name || `plan_${index + 1}`);
  const id = String(plan.id || plan._id || planType || `plan_${index + 1}`);
  const priceCents = parseNumericPrice(plan.priceCents);
  const prices = normalizePriceMap(plan);
  const resolvedPrice = priceCents !== null ? priceCents / 100 : prices.monthly ?? null;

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

export const getSubscriptionPlans = async (): Promise<SubscriptionPlan[]> => {
  const response = await apiClient.get<unknown>('/subscriptions/plans');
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
