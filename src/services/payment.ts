import apiClient from './api';
import type {
  BillingFrequency,
  PlanType,
  PaymentConfirmResponse,
  PaymentIntentResponse,
  PaymentUpgradeResponse,
  SuccessResponse,
} from './types';

export const createPaymentIntent = async (): Promise<PaymentIntentResponse> => {
  const response = await apiClient.post<PaymentIntentResponse>('/payments/create-intent');
  return response.data;
};

export const confirmPayment = async (paymentIntentId: string): Promise<PaymentConfirmResponse> => {
  const response = await apiClient.post<PaymentConfirmResponse>('/payments/confirm', { paymentIntentId });
  return response.data;
};

export const cancelSubscription = async (): Promise<SuccessResponse> => {
  const response = await apiClient.post<SuccessResponse>('/payments/cancel');
  return response.data;
};


const PLAN_TYPE_VALUES: PlanType[] = ['Free', 'Farmers', 'Government', 'Research' , 'NGOs', 'Agribusinesses', 'Integrated'];

const PLAN_DISPLAY_LABEL_TO_TYPE: Record<string, PlanType> = {
  free: 'Free',
  'farmers, cooperatives & communities': 'Farmers',
  'government & public institutions': 'Government',
  'research & academia': 'Research',
  'foundations, ngos & development partners': 'NGOs',
  'agribusinesses & financial institutions': 'Agribusinesses',
  'integrated account': 'Integrated',
};

const normalizePlanType = (planType: string): PlanType => {
  const trimmed = planType.trim();
  if (PLAN_TYPE_VALUES.includes(trimmed as PlanType)) return trimmed as PlanType;

  const mappedPlanType = PLAN_DISPLAY_LABEL_TO_TYPE[trimmed.toLowerCase()];
  if (mappedPlanType) return mappedPlanType;

  throw new Error('Please select a valid subscription plan.');
};

const normalizeBillingFrequency = (billingFrequency: BillingFrequency): BillingFrequency => {
  if (billingFrequency === 'monthly' || billingFrequency === 'quarterly' || billingFrequency === 'yearly') {
    return billingFrequency;
  }

  throw new Error('Please select a valid billing frequency.');
};

export const upgradeSubscription = async (planType: string, billingFrequency: BillingFrequency = 'monthly'): Promise<PaymentUpgradeResponse> => {
  const normalizedPlan = normalizePlanType(planType);
  if (normalizedPlan === 'Free') {
    throw new Error('To switch to the Free plan, please go to your account settings and cancel your current subscription.');
  }

  const response = await apiClient.post<PaymentUpgradeResponse>('/payments/upgrade', {
    planType: normalizedPlan,
    billingFrequency: normalizeBillingFrequency(billingFrequency),
  });
  return response.data;
};
