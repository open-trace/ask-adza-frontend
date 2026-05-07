import apiClient from './api';
import type {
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
  priceCents?: number | string;
  currency?: string;
  interval?: 'month' | 'year' | string;
  features?: string[];
};

const parseNumericPrice = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const normalizePlan = (plan: RawSubscriptionPlan, index: number): SubscriptionPlan => {
  const currency = (plan.currency || 'USD').toUpperCase();
  const planType = String(plan.planType || `plan_${index + 1}`);
  const id = String(plan.id || plan._id || planType || `plan_${index + 1}`);
  const priceCents = parseNumericPrice(plan.priceCents);
  const directPrice = parseNumericPrice(plan.price);
  const amountPrice = parseNumericPrice(plan.amount);
  const monthlyPrice = parseNumericPrice(plan.monthlyPrice);
  const resolvedPrice = priceCents !== null
    ? priceCents / 100
    : directPrice ?? amountPrice ?? monthlyPrice;

  return {
    id,
    planType,
    name: String(plan.name || plan.planType || 'Subscription Plan'),
    description: String(plan.description || ''),
    price: resolvedPrice,
    currency,
    interval: plan.interval,
    features: plan.features,
  };
};

export const getSubscriptionPlans = async (): Promise<SubscriptionPlan[]> => {
  const response = await apiClient.get<RawSubscriptionPlan[]>('/subscriptions/plans');
  return (response.data || []).map(normalizePlan);
};

export const selectSubscription = async (planType: string): Promise<SubscriptionSelectResponse> => {
  const response = await apiClient.post<SubscriptionSelectResponse>('/subscriptions/select', { planType });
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
