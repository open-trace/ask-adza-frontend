import { ChatCategory } from './constants';

// User Types
export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

// Auth Response Types
export interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
  message: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface SignUpRequest {
  email: string;
  password: string;
  name?: string;
}

// Message Types
export interface Message {
  id: string;
  chatId: string;
  role: 'user' | 'assistant';
  content: string;
  metadata: any | null;
  createdAt: string;
}

// Chat Types
export interface Chat {
  id: string;
  title: string;
  category: ChatCategory | null;
  userId: string;
  createdAt: string;
  updatedAt?: string;
  messages?: Message[];
}

export interface ChatListItem {
  id: string;
  title: string;
  category: ChatCategory | null;
  createdAt: string;
}

export interface CreateChatRequest {
  message: string;
  category?: ChatCategory;
}

export interface SendMessageRequest {
  message: string;
}

export interface UpdateChatTitleRequest {
  title: string;
}

// API Response Types
export interface ApiError {
  success?: boolean;
  error?: string;
  message?: string;
}

export interface SuccessResponse {
  success: boolean;
  message: string;
}

// Q&A History Types
export interface QAHistoryItem {
  id: string;
  question: string;
  answer: string;
  chatId: string;
  createdAt: string;
}
