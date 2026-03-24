import apiClient from './api';
import { STORAGE_KEYS } from './constants';
import { 
  AuthResponse, 
  LoginRequest, 
  SignUpRequest, 
  User,
  SuccessResponse 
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
export const signUp = async (data: SignUpRequest): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>('/api/auth/signup', data);
  
  // Store token
  if (response.data.token) {
    setAuthToken(response.data.token);
  }
  
  return response.data;
};

// Login API
export const login = async (data: LoginRequest): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>('/api/auth/login', data);
  
  // Store token
  if (response.data.token) {
    setAuthToken(response.data.token);
  }
  
  return response.data;
};

// Logout API
export const logout = async (): Promise<SuccessResponse> => {
  const response = await apiClient.post<SuccessResponse>('/api/auth/logout');
  
  // Clear token
  clearAuthToken();
  
  return response.data;
};

// Get current user profile
export const getCurrentUser = async (): Promise<User> => {
  const response = await apiClient.get<User>('/api/users/me');
  return response.data;
};

// Update user profile
export const updateUserProfile = async (data: Partial<User> & { password?: string }): Promise<User> => {
  const response = await apiClient.put<User>('/api/users/me', data);
  return response.data;
};

// Delete user account
export const deleteUserAccount = async (password: string): Promise<SuccessResponse> => {
  const response = await apiClient.delete<SuccessResponse>('/api/users/me', {
    data: { password }
  });
  
  // Clear token
  clearAuthToken();
  
  return response.data;
};
