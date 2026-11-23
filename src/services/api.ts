import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig, Method } from 'axios';
import { API_BASE_URL, STORAGE_KEYS } from './constants';
import { ApiError, UsageSummary } from './types';

export const CHAT_REQUEST_TIMEOUT_MS = 120000;
export const CHAT_TIMEOUT_ERROR_MESSAGE = 'The response is taking longer than expected. Please try again.';

export class ApiRequestError extends Error {
  status?: number;
  usage?: UsageSummary;
  code?: string;
  missing?: string[];
  retryAfter?: number;

  constructor(message: string, status?: number, usage?: UsageSummary, code?: string, missing?: string[], retryAfter?: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.usage = usage;
    this.code = code;
    this.missing = missing;
    this.retryAfter = retryAfter;
  }
}

const isChatMessageRequest = (method?: Method | string, url?: string): boolean => {
  if (method?.toLowerCase() !== 'post' || !url) return false;

  const pathname = url.split('?')[0].replace(/^\/api/, '');
  return pathname === '/chats' || /^\/chats\/[^/]+\/messages$/.test(pathname);
};

export const getDeviceId = (): string | null => {
  try {
    let id = localStorage.getItem('deviceId');
    if (!id) {
      id = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2) + Date.now().toString(36);
      localStorage.setItem('deviceId', id);
    }
    return id;
  } catch {
    return null; // Storage disabled or private browsing
  }
};

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds
});

// Request interceptor to add auth token and device ID
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const deviceId = getDeviceId();
    if (deviceId && config.headers) {
      config.headers['x-device-id'] = deviceId;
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
    if (error.response?.data?.code === 'COUNTRY_REQUIRED') {
      window.dispatchEvent(new CustomEvent('auth:country-required'));
    }

    if (error.response?.data?.code === 'ONBOARDING_REQUIRED') {
      window.dispatchEvent(new CustomEvent('auth:onboarding-required'));
    }

    // Handle 401 Unauthorized - token expired or invalid
    if (error.response?.status === 401) {
      // Clear token and redirect to login
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      // the gues link has been switched off; the app shows "test access has ended"
      if (error.response.data?.code === 'GUEST_ACCESS_DISABLED') {
        window.dispatchEvent(new CustomEvent('auth:guest-access-disabled'))
      }
      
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

    // Errors with a code (AI_UNAVAILABLE, AI_ERROR, FEEDBACK_UNAVAILABLE, ...) carry a message
    // for the user, and the screen that made the call shows it.
    if (!error.response || (error.response.status >= 500 && !error.response.data?.code)) {
      window.dispatchEvent(new CustomEvent('app:toast', {
        detail: { type: 'error', message: 'A network or server error occurred. Please try again.' }
      }));
    }

    const errorMessage = isTimeout && isChatMessageRequest(error.config?.method, error.config?.url)
      ? CHAT_TIMEOUT_ERROR_MESSAGE
      : (
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.message ||
        'An unexpected error occurred'
      );

    return Promise.reject(new ApiRequestError(errorMessage, error.response?.status, error.response?.data?.usage, error.response?.data?.code, error.response?.data?.missing, error.response?.data?.retryAfter));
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
