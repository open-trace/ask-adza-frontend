import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig, Method } from 'axios';
import { API_BASE_URL, STORAGE_KEYS } from './constants';
import { ApiError } from './types';

export const CHAT_REQUEST_TIMEOUT_MS = 120000;
export const CHAT_TIMEOUT_ERROR_MESSAGE = 'The response is taking longer than expected. Please try again.';

const isChatMessageRequest = (method?: Method | string, url?: string): boolean => {
  if (method?.toLowerCase() !== 'post' || !url) return false;

  const pathname = url.split('?')[0].replace(/^\/api/, '');
  return pathname === '/chats' || /^\/chats\/[^/]+\/messages$/.test(pathname);
};

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    // Handle 401 Unauthorized - token expired or invalid
    if (error.response?.status === 401) {
      // Clear token and redirect to login
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      
      // Check if it's a token expiration message
      const errorMessage = error.response.data?.error || error.response.data?.message;
      if (errorMessage?.includes('token') || errorMessage?.includes('Token')) {
        // You can emit a custom event here to trigger logout in the app
        window.dispatchEvent(new CustomEvent('auth:logout', { 
          detail: { reason: 'token_expired' } 
        }));
      }
    }

    const isTimeout = error.code === 'ECONNABORTED' || error.message.toLowerCase().includes('timeout');
    const errorMessage = isTimeout && isChatMessageRequest(error.config?.method, error.config?.url)
      ? CHAT_TIMEOUT_ERROR_MESSAGE
      : (
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.message ||
        'An unexpected error occurred'
      );

    return Promise.reject(new Error(errorMessage));
  }
);

export default apiClient;

// Helper function to handle API errors
export const handleApiError = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  if (axios.isAxiosError(error)) {
    return error.response?.data?.error || error.response?.data?.message || error.message;
  }
  return 'An unexpected error occurred';
};
