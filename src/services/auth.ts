import apiClient from './api';
import { STORAGE_KEYS } from './constants';
import { 
  AuthResponse, 
  GoogleAuthResponse,
  SetCountryResponse,
  SignUpResponse,
  LoginRequest, 
  SignUpRequest, 
  User,
  SuccessResponse,
  UserSettings,
  VerifyEmailResponse,
  VerifyEmailChangeResponse,
  ResendVerificationRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  OnboardingRequest
} from './types';

// Store token in localStorage
export const setAuthToken = (token: string): void => {
  localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
};

// Get token from localStorage
export const getAuthToken = (): string | null => {
  return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
};

// Remove token from localStorage
export const clearAuthToken = (): void => {
  localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
};

// Check if user is authenticated
export const isAuthenticated = (): boolean => {
  return !!getAuthToken();
};

// Sign Up API
// Backend verification email should link to: https://askadza.com/verify-email?token=<token>
export const signUp = async (data: SignUpRequest): Promise<SignUpResponse> => {
  const response = await apiClient.post<SignUpResponse>('/auth/signup', data);
  return response.data;
};

// Login API
export const login = async (data: LoginRequest): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>('/auth/login', data);

  if (response.data.token) setAuthToken(response.data.token);
  return response.data;
};

export const googleLogin = async (idToken: string): Promise<GoogleAuthResponse> => {
  const response = await apiClient.post<GoogleAuthResponse>('/auth/google', { idToken });

  if (response.data.token) setAuthToken(response.data.token);
  return response.data;
};

// Start a guest session from the shared test link. 
export const startGuestSession = async (key: string): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>('/auth/guest-access', { key });
  if (response.data.token) setAuthToken(response.data.token);
  return response.data;
}

// Logout API
export const logout = async (): Promise<SuccessResponse> => {
  const response = await apiClient.post<SuccessResponse>('/auth/logout');
  clearAuthToken();
  return response.data;
};

export const verifyEmail = async (token: string): Promise<VerifyEmailResponse> => {
  const response = await apiClient.get<VerifyEmailResponse>(`/auth/verify-email?token=${encodeURIComponent(token)}`);
  return response.data;
};

export const resendVerification = async (data: ResendVerificationRequest): Promise<SuccessResponse> => {
  const response = await apiClient.post<SuccessResponse>('/auth/resend-verification', data);
  return response.data;
};


export const forgotPassword = async (data: ForgotPasswordRequest): Promise<SuccessResponse> => {
  const response = await apiClient.post<SuccessResponse>('/auth/forgot-password', data);
  return response.data;
};

export const resetPassword = async (data: ResetPasswordRequest): Promise<SuccessResponse> => {
  const response = await apiClient.post<SuccessResponse>('/auth/reset-password', data);
  return response.data;
};
// Get current user profile
export const getCurrentUser = async (): Promise<User> => {
  const response = await apiClient.get<User>('/users/me');
  return response.data;
};

// Update user profile
export const updateUserProfile = async (
  data: Partial<User> & { password?: string }
): Promise<User> => {
  const response = await apiClient.put<User>('/users/me', data);
  return response.data;
};

export const submitOnboarding = async (data: OnboardingRequest): Promise<{ success: boolean; message: string; user: User }> => {
  const response = await apiClient.post<{ success: boolean; message: string; user: User }>('/users/onboarding', data);
  return response.data;
};

export const setUserCountry = async (country: string): Promise<SetCountryResponse> => {
  const response = await apiClient.patch<SetCountryResponse>('/users/country', { country });
  return response.data;
};

// Delete user account
export const deleteUserAccount = async (password: string): Promise<SuccessResponse> => {
  const response = await apiClient.delete<SuccessResponse>('/users/me', {
    data: { password },
  });

  clearAuthToken();
  return response.data;
};

export const deleteGoogleUserAccount = async (idToken: string): Promise<SuccessResponse> => {
  const response = await apiClient.delete<SuccessResponse>('/users/me', {
    data: { idToken },
  });

  clearAuthToken();
  return response.data;
};

export const getUserSettings = async (): Promise<UserSettings> => {
  const response = await apiClient.get<UserSettings>('/users/settings');
  return response.data;
};

export const updateUserSettings = async (data: Partial<UserSettings>): Promise<UserSettings> => {
  const response = await apiClient.put<UserSettings>('/users/settings', data);
  return response.data;
};

export const verifyEmailChange = async (token: string): Promise<VerifyEmailChangeResponse> => {
  const response = await apiClient.get<VerifyEmailChangeResponse>(`/auth/verify-email-change?token=${encodeURIComponent(token)}`);
  return response.data;
};

