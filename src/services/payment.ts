import apiClient from './api';
import type {
  BillingFrequency,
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

export const upgradeSubscription = async (planType: string, billingFrequency: BillingFrequency = 'monthly'): Promise<PaymentUpgradeResponse> => {
  const response = await apiClient.post<PaymentUpgradeResponse>('/payments/upgrade', { planType, billingFrequency });
  return response.data;
};
