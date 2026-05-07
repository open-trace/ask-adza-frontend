import apiClient from './api';
import type {
  CurrentSubscription,
  SubscriptionActiveResponse,
  SubscriptionPlan,
  SubscriptionSelectResponse,
} from './types';

export const getSubscriptionPlans = async (): Promise<SubscriptionPlan[]> => {
  const response = await apiClient.get<SubscriptionPlan[]>('/subscriptions/plans');
  return response.data;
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
