import { ChatCategory } from './constants';

// User Types
export interface User {
  id: string;
  email: string;
  name: string;
  country?: string | null;
  organization?: string | null;
  profession?: string | null;
  intendedUsage?: string | null;
  termsAcceptedAt?: string | null;
  acknowledgements?: {
    privacyPolicy: boolean;
    termsOfUse: boolean;
    knowledgeCentre: boolean;
  };
  authProvider?: string;
  provider?: string;
  hasPassword?: boolean;
  isGuest?: boolean;
  emailChangePending?: boolean;
  pendingEmail?: string;
  message?: string;
  createdAt: string;
}

// Auth Response Types
export interface SignUpResponse {
  success: boolean;
  message: string;
  user: User;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
  profileComplete?: boolean;
  message: string;
}

export interface GoogleAuthResponse extends AuthResponse {
  profileComplete: boolean;
}

export interface SetCountryResponse {
  success: boolean;
  message: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface SignUpRequest {
  email: string;
  password: string;
  name?: string;
  country: string;
}

export interface VerifyEmailResponse {
  success: boolean;
  message: string;
  user: User;
}

export interface VerifyEmailChangeResponse {
  success: boolean;
  message: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
}

export interface ResendVerificationRequest {
  email: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface Citation {
  id: number | string;
  kind?: string;
  text: string;
  url?: string | null;
}

export interface AcfMetadata {
  band: "very_strong" | "strong" | "moderate" | "limited" | "low" | "no_evidence";
  band_label: string;
  score: number;
  explanation: string;
}

export interface ArtifactMetadata {
  id: string;
  kind: "csv" | "chart" | "docx" | "pdf" | "html";
  filename: string;
  mime_type: string;
  summary: string;
  citation_ids: number[];
  byte_size: number;
}

// GET /chats/messages/:messageId/artifacts/:artifactId/download (API v1.2)
export interface ArtifactDownloadLink {
  url: string;
  filename: string;
  expiresInSeconds: number;
}

export interface FeedbackMetadata {
  score: 1 | 0;
  comment: string | null;
  submittedAt: string;
}

export interface MessageMetadata {
  citations?: Citation[];
  acf?: AcfMetadata;
  artifacts?: ArtifactMetadata[];
  feedback?: FeedbackMetadata;
  [key: string]: unknown;
}

export interface UsageSummary {
  usageCreditsUsed?: number;
  usageCreditsLimit?: number | null;
  usageCreditsRemaining?: number | null;
  usagePercent?: number;
  remainingPercent?: number;
  isUnlimited?: boolean;
}

// Message Types
export interface Message {
  id: string;
  chatId: string;
  role: 'user' | 'assistant';
  content: string;
  metadata: MessageMetadata | null;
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
  usage?: UsageSummary;
}

export interface ChatListItem {
  id: string;
  title: string;
  category: ChatCategory | null;
  archived?: boolean;
  createdAt: string;
}

export interface CreateChatRequest {
  message: string;
  perspective?: ChatCategory;
}

export interface SendMessageRequest {
  message: string;
  perspective?: ChatCategory;
}

export interface UpdateChatTitleRequest {
  title: string;
}

// API Response Types
export interface ApiError {
  success?: boolean;
  error?: string;
  message?: string;
  usage?: UsageSummary;
  code?: string;
  missing?: string[];
  retryAfter?: number;
}

export interface SuccessResponse {
  success?: boolean;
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

export interface UserSettings {
  theme: 'light' | 'dark';
  notifications: boolean;
  chatHistoryEnabled: boolean;
  language: 'en' | 'es' | 'fr' | 'de' | 'pt' | 'zh';
  modelTemperature: number;
  exportFormat: 'json' | 'pdf' | 'csv';
}

export interface ShareChatResponse {
  message: string;
  shareToken: string;
  shareLink: string;
}


export type BillingFrequency = 'monthly' | 'quarterly' | 'yearly';
export type PlanType = 'Free' | 'Farmers' | 'Government' | 'Research' | 'NGOs' | 'Agribusinesses' | 'Integrated';

export interface LocalPrice {
  amount: number;
  currency: string;
  isEstimate?: boolean;
}

export interface LocalPricingStatus {
  requestedCurrency?: string;
  available?: boolean;
  isEstimate?: boolean;
  reason?: string | null;
}

export interface SubscriptionPlan {
  id: string;
  planType: PlanType | string;
  name: string;
  description: string;
  price: number | null;
  currency: string;
  interval?: 'month' | 'year' | string;
  features?: string[];
  prices?: Partial<Record<BillingFrequency, number>>;
  pricing?: Partial<Record<BillingFrequency, number>>;
  localPrice?: LocalPrice | null;
  localPrices?: Partial<Record<BillingFrequency, LocalPrice | null>>;
  localEquivalentMonthlyPrices?: Partial<Record<BillingFrequency, LocalPrice | null>>;
  localPricing?: LocalPricingStatus;
  queryLimit?: number | null;
  queriesPerMonth?: number | null;
}

export interface CurrentSubscription {
  id?: string;
  planType?: PlanType | string;
  plan?: PlanType | string;
  planName?: string;
  status?: string;
  billingFrequency?: BillingFrequency | string;
  price?: number | string | null;
  currentPrice?: number | string | null;
  queriesUsedThisMonth?: number;
  queriesPerMonth?: number | null;
  monthlyQueryLimit?: number | null;
  queryLimit?: number | null;
  renewalDate?: string;
  monthResetDate?: string;
  isActive?: boolean;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd?: boolean;
  usage?: UsageSummary;
}

export interface SubscriptionActiveResponse {
  success?: boolean;
  isActive: boolean;
  status?: string;
  message?: string;
}

export interface SubscriptionSelectResponse {
  success?: boolean;
  message: string;
  status?: 'active' | 'pending_payment' | string;
  subscription?: CurrentSubscription;
}

export interface PaymentIntentResponse {
  success?: boolean;
  clientSecret?: string;
  paymentIntentId?: string;
  publishableKey: string;
  requiresPayment?: boolean;
  status?: string;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  message?: string;
}

export interface PaymentConfirmResponse {
  success?: boolean;
  message: string;
  subscription?: CurrentSubscription;
}

export interface PaymentUpgradeResponse {
  success?: boolean;
  status?: 'updated' | 'pending_payment' | string;
  message: string;
  subscription?: CurrentSubscription;
  clientSecret?: string;
  paymentIntentId?: string;
  publishableKey?: string;
}

export interface OnboardingRequest {
  role: string;
  organization?: string | null;
  intendedUsage: string;
  acknowledgements: {
    privacyPolicy: boolean;
    termsOfUse: boolean;
    knowledgeCentre: boolean;
  };
}


