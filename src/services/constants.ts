// API Configuration
const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'https://api.askadza.com';
const normalizedApiBaseUrl = rawApiBaseUrl
  .replace(/\/+$/, '') // Remove trailing slash
  .replace(/\/api$/, ''); // Prevent /api/api when env already includes /api

export const API_BASE_URL = `${normalizedApiBaseUrl}/api`;

// Temporary maintenance mode flag for login and registration availability
export const MAINTENANCE_MODE = false;

// LocalStorage Keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'ask-adza-token',
  THEME: 'ask-adza-theme',
} as const;

// Valid chat categories
export const CHAT_CATEGORIES = {
  GOVERNMENT: 'Government',
  NGOS: 'NGOs',
  AGRIBUSINESSES: 'Agribusinesses',
  FARMERS: 'Farmers',
  RESEARCH: 'Research',
} as const;

export type ChatCategory = typeof CHAT_CATEGORIES[keyof typeof CHAT_CATEGORIES];
