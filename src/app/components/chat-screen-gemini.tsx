import { useState, useEffect, useRef, useMemo } from 'react';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import {
  Send,
  Menu,
  Plus,
  Sun,
  Moon,
  Sparkles,
  MessageSquare,
  Settings,
  HelpCircle,
  Loader2,
  Search,
  MoreHorizontal,
  ChevronDown,
  ChevronRight,
  Share2,
  Pencil,
  Pin,
  Archive,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  X,
  ArrowUpRight,
  Monitor,
  User as UserIcon,
  BadgeCheck,
  ReceiptText,
  ArchiveRestore,
  ThumbsUp,
  ThumbsDown,
  Download,
  Lock, Eye, EyeOff,
  Maximize2,
  Minimize2,
  ArrowUp,
  Copy,
  Check,
  Info,
  ExternalLink
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Button } from './ui/button';
import { useTheme } from './theme-provider';
import { useToast } from './toast-provider';
import { SubscriptionScreen } from './subscription-screen';
import { GoogleSignInButton } from './google-sign-in-button';
import {
  logout as logoutApi,
  getCurrentUser,
  updateUserProfile,
  deleteGoogleUserAccount,
  deleteUserAccount,
} from '../../services/auth';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Textarea } from './ui/textarea';
import {
  getAllChats,
  createChat,
  getChat,
  sendMessage,
  deleteChat as deleteChatApi,
  updateChatTitle,
  archiveChat,
  shareChat,
  unarchiveChat,
  submitMessageFeedback,
  getArtifactDownloadLink
} from '../../services/chat';
import { ApiRequestError, handleApiError } from '../../services/api';
import { CHAT_CATEGORIES, API_BASE_URL, type ChatCategory } from '../../services/constants';
import { getCurrentSubscription, getSubscriptionPlans, isSubscriptionActive } from '../../services/subscription';
import { cancelSubscription, confirmPayment, upgradeSubscription } from '../../services/payment';
import type { BillingFrequency, User, Chat as ChatType, ChatListItem, Citation, CurrentSubscription, Message, PaymentUpgradeResponse, SubscriptionPlan, UsageSummary } from '../../services/types';
import { BILLING_FREQUENCIES, PLAN_CONTENT, ROLE_OPTIONS, PLAN_ORDER, formatCurrency, formatQueryLimit, formatUsageSummary, getCurrencyForCountry, isPlanType, type PlanType } from './pricing-data';

function UpgradePaymentForm({ intent, onActivated, setError, setSuccess, setSubmitting }: { intent: PaymentUpgradeResponse; onActivated: () => Promise<void>; setError: (message: string | null) => void; setSuccess: (message: string | null) => void; setSubmitting: (submitting: boolean) => void }) {
  const { toast } = useToast();
  const stripe = useStripe();
  const elements = useElements();
  const [confirming, setConfirming] = useState(false);

  const confirm = async () => {
    if (!stripe || !elements || !intent.clientSecret || !intent.paymentIntentId) return;
    setConfirming(true);
    setSubmitting(true);
    
    setSuccess(null);
    try {
      const result = await stripe.confirmPayment({ elements, redirect: 'if_required' });
      if (result.error) throw new Error(result.error.message || 'Payment confirmation failed.');

      try {
        await confirmPayment(intent.paymentIntentId);
      } catch (confirmError) {
        const subscription = await getCurrentSubscription().catch(() => null);
        const isActive = subscription?.isActive === true || subscription?.status?.toLowerCase() === 'active' || subscription?.status?.toLowerCase() === 'past_due';
        if (!isActive) throw confirmError;
      }

      setSuccess('Payment confirmed and subscription updated.');
      await onActivated();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setConfirming(false);
      setSubmitting(false);
    }
  };

  return <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-700 dark:bg-[#1a1b1d]">
    <PaymentElement />
    <Button type="button" disabled={!stripe || !elements || confirming} onClick={confirm} className="h-11 w-full rounded-full bg-[#166616] text-white hover:bg-[#0f4d0f]">
      {confirming ? 'Confirming payment...' : 'Confirm upgrade payment'}
    </Button>
  </div>;
}

interface ChatScreenProps {
  onLogout: () => void;
  onSubscriptionRequired: () => void;
  onSubscriptionActivated: () => void;
  onboardingIncomplete: boolean;
  user: User;
}


const INTEGRATED_PLAN_TYPE = 'integrated';
const FREE_PLAN_TYPE = 'free';

const isFreeOrIntegratedPlan = (planType?: string | null): boolean => {
  const normalized = typeof planType === 'string' ? planType.trim().toLowerCase() : '';
  return normalized === FREE_PLAN_TYPE || normalized === INTEGRATED_PLAN_TYPE;
};


type UpgradePlanOption = {
  label: string;
  value: PlanType;
};

const PLAN_DISPLAY_LABEL_TO_TYPE: Record<string, PlanType> = {
  free: 'Free',
  'farmers, cooperatives & communities': 'Farmers',
  'government & public institutions': 'Government',
  'research & academia': 'Research',
  'foundations, ngos & development partners': 'NGOs',
  'agribusinesses & financial institutions': 'Agribusinesses',
  'integrated account': 'Integrated',
};

const normalizeUpgradePlanType = (value?: string | null): PlanType | null => {
  if (!value) return null;
  const trimmed = value.trim();
  if (isPlanType(trimmed)) return trimmed;
  return PLAN_DISPLAY_LABEL_TO_TYPE[trimmed.toLowerCase()] ?? null;
};

const buildUpgradePlanOptions = (apiPlans: SubscriptionPlan[], includeFree = false): UpgradePlanOption[] => {
  const options: UpgradePlanOption[] = [];
  const seenPlanTypes = new Set<PlanType>();
  const sourcePlans = apiPlans.length > 0 ? apiPlans : PLAN_ORDER.map((planType) => ({
    id: planType,
    planType,
    name: PLAN_CONTENT[planType].displayName,
  }));

  sourcePlans.forEach((plan) => {
    const value = normalizeUpgradePlanType(plan.planType) ?? normalizeUpgradePlanType(plan.name);
    if (!value || (value === 'Free' && !includeFree) || seenPlanTypes.has(value)) return;

    seenPlanTypes.add(value);
    options.push({
      value,
      label: PLAN_CONTENT[value]?.displayName ?? plan.name ?? value,
    });
  });

  return options;
};


const getMessageCitations = (message: Message): Citation[] => {
  if (message.role !== 'assistant') return [];
  const citations = message.metadata?.citations;
  return Array.isArray(citations) ? citations.filter((citation) => citation?.text) : [];
};


const renderMessageContent = (content: string, citations: Citation[]) => {
  if (citations.length === 0) return content;
  const citationById = new Map(citations.map((citation) => [String(citation.id), citation]));

  return content.split(/(\[\d+\])/g).map((part, index) => {
    const markerMatch = part.match(/^\[(\d+)\]$/);
    if (!markerMatch) return <span key={`${part}-${index}`}>{part}</span>;

    const citation = citationById.get(markerMatch[1]);
    if (!citation) return <span key={`${part}-${index}`} className="font-medium text-[#166616] dark:text-[#9eff9c]">{part}</span>;

    return (
      <a
        key={`${part}-${index}`}
        href={`#source-${citation.id}`}
        aria-label={`Jump to source ${citation.id}`}
        className="font-medium text-[#166616] underline decoration-dotted underline-offset-2 hover:text-[#0f4d0f] dark:text-[#9eff9c] dark:hover:text-[#c8ffc7]"
      >
        {part}
      </a>
    );
  });
};

const isAllowedActiveStatus = (subscription?: CurrentSubscription | null): boolean => {
  const status = typeof subscription?.status === 'string' ? subscription.status.toLowerCase() : '';
  return subscription?.isActive === true || status === 'active' || status === 'past_due';
};

const getLatestUsage = (chat?: ChatType | null, subscription?: CurrentSubscription | null): UsageSummary | null =>
  chat?.usage ?? subscription?.usage ?? null;

const getFullPlanName = (planType: string) => {
  switch (planType) {
    case 'Free': return 'Free Plan';
    case 'Farmers': return 'Farmers, Cooperatives & Communities Plan';
    case 'Government': return 'Government & Public Institutions Plan';
    case 'Research': return 'Research & Academia Plan';
    case 'NGOs': return 'Foundations, NGOs & Development Partners Plan';
    case 'Agribusinesses': return 'Agribusinesses & Financial Institutions Plan';
    case 'Integrated': return 'Integrated Plan';
    default: return `${planType || 'Free'} Plan`;
  }
};

const MONTHLY_USAGE_LIMIT_TITLE = 'You’ve reached your monthly Free plan limit';
const MONTHLY_USAGE_LIMIT_DESCRIPTION = 'Your free monthly usage has been used up. Upgrade your plan to continue asking Ask ADZA questions this month.';

const isUsageAtLimit = (usage?: UsageSummary | null): boolean => {
  if (!usage || usage.isUnlimited) return false;
  return (typeof usage.usageCreditsRemaining === 'number' && usage.usageCreditsRemaining <= 0)
    || (typeof usage.usagePercent === 'number' && usage.usagePercent >= 100);
};

const isMonthlyUsageLimitError = (error: unknown): error is ApiRequestError => {
  if (!(error instanceof ApiRequestError)) return false;
  const message = error.message.toLowerCase();
  const mentionsUsageLimit = message.includes('usage') && message.includes('limit');
  return (error.status === 429 && (mentionsUsageLimit || isUsageAtLimit(error.usage)))
    || (message.includes('monthly') && mentionsUsageLimit);
};

// AI service failures (API v1.2). None of these use credits, and AI_RATE_LIMITED is not the
// monthly limit, so they must never open the upgrade notice.
const AI_SERVICE_ERROR_CODES = ['AI_RATE_LIMITED', 'AI_UNAVAILABLE', 'AI_ERROR', 'AI_REQUEST_INVALID'];

const isAiServiceError = (error: unknown): error is ApiRequestError =>
  error instanceof ApiRequestError && Boolean(error.code && AI_SERVICE_ERROR_CODES.includes(error.code));

function AssistantMessageMarkdown({ content, citations }: { content: string; citations: Citation[] }) {
  const processedContent = useMemo(() => {
    if (!citations || citations.length === 0) return content;
    const citationIds = new Set(citations.map((c) => String(c.id)));
    return content.replace(/\[(\d+)\](?!\()/g, (match, id) => {
      if (citationIds.has(id)) {
        return `[${match}](#source-${id})`;
      }
      return match;
    });
  }, [content, citations]);

  return (
    <div className="prose prose-sm dark:prose-invert max-w-none text-inherit leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          table: ({ node, ...props }) => (
            <div className="w-full overflow-x-auto my-3 scrollbar-thin">
              <table className="min-w-full divide-y divide-neutral-300 dark:divide-neutral-700 border border-neutral-300 dark:border-neutral-700 text-sm" {...props} />
            </div>
          ),
          th: ({ node, ...props }) => (
            <th className="px-3 py-2 text-left font-semibold bg-neutral-100 dark:bg-neutral-800 border-b border-neutral-300 dark:border-neutral-700" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="px-3 py-2 border-b border-neutral-200 dark:border-neutral-800 align-top" {...props} />
          ),
          a: ({ node, href, children, ...props }) => {
            const isCitationJump = href?.startsWith('#source-');
            return (
              <a
                href={href}
                target={isCitationJump ? undefined : '_blank'}
                rel={isCitationJump ? undefined : 'noopener noreferrer'}
                className="font-medium text-[#166616] underline decoration-dotted underline-offset-2 hover:text-[#0f4d0f] dark:text-[#9eff9c] dark:hover:text-[#c8ffc7]"
                {...props}
              >
                {children}
              </a>
            );
          },
          h1: ({ node, ...props }) => <h1 className="text-xl font-bold mt-4 mb-2" {...props} />,
          h2: ({ node, ...props }) => <h2 className="text-lg font-bold mt-3 mb-2" {...props} />,
          h3: ({ node, ...props }) => <h3 className="text-base font-semibold mt-2 mb-1" {...props} />,
          p: ({ node, ...props }) => <p className="mb-2 last:mb-0 leading-relaxed" {...props} />,
          ul: ({ node, ...props }) => <ul className="list-disc pl-5 mb-2 space-y-1" {...props} />,
          ol: ({ node, ...props }) => <ol className="list-decimal pl-5 mb-2 space-y-1" {...props} />,
          li: ({ node, ...props }) => <li className="leading-relaxed" {...props} />,
          blockquote: ({ node, ...props }) => (
            <blockquote className="border-l-4 border-neutral-300 dark:border-neutral-600 pl-4 py-1 italic my-2" {...props} />
          ),
          code: ({ node, className, children, ...props }: any) => {
            const isInline = !className;
            return isInline ? (
              <code className="px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800 text-xs font-mono" {...props}>
                {children}
              </code>
            ) : (
              <code className={`${className} block p-2 rounded bg-neutral-200 dark:bg-neutral-800 text-xs font-mono overflow-x-auto`} {...props}>
                {children}
              </code>
            );
          }
        }}
      >
        {processedContent}
      </ReactMarkdown>
    </div>
  );
}

function MessageCitations({ citations, theme }: { citations: Citation[]; theme: string }) {
  if (!Array.isArray(citations) || citations.length === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {citations.map((citation) => {
        const shortName = getShortCitationName(citation.text);
        
        if (citation.url) {
          return (
            <a 
              key={`${citation.id}-${citation.text}`}
              href={citation.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors dark:bg-[#1a1b1d] dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 bg-neutral-100 border-neutral-200 text-neutral-700 hover:bg-neutral-200"
              title={citation.text}
            >
              <span>{shortName}</span>
              <ExternalLink className="w-3 h-3 text-neutral-400" />
            </a>
          );
        }

        return (
          <div
            key={`${citation.id}-${citation.text}`}
            title={citation.text}
            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border dark:bg-[#1a1b1d] dark:border-neutral-700 dark:text-neutral-400 bg-neutral-100 border-neutral-200 text-neutral-600"
          >
            {shortName}
          </div>
        );
      })}
    </div>
  );
}

const suggestionPrompts = [
  {
    title: "Government & Public Institutions",
    category: CHAT_CATEGORIES.GOVERNMENT,
    description: "Quickly understand production trends, regional risks, and food security pressures to support planning, policy design, and resource allocation, without waiting months for reports.",
    questions: [
      "What is the current state of cassava in Nigeria?",
      "Which regions in Kenya have seen declining maize yields over the past three seasons?",
      "Have maize yields in Kenya declined in recent seasons?",
      "How have staple crop prices evolved this season, and where are price pressures emerging?"
    ]
  },
  {
    title: "Development Partners & Foundations",
    category: CHAT_CATEGORIES.NGOS,
    description: "Identify priority regions, overlapping climate–nutrition–market risks, and monitor program relevance using consistent, localized intelligence rather than fragmented project data.",
    questions: [
      "How has rainfall variability affected rice production in Sierra Leone recently?",
      "Where are smallholder farmers most exposed to price volatility for staple crops?",
      "How have agricultural conditions changed in regions where we are already operating?",
      "Which regions should be prioritized for early intervention based on combined risk indicators?"
    ]
  },
  {
    title: "Private Sector Actors",
    category: CHAT_CATEGORIES.AGRIBUSINESSES,
    description: "Assess production stability, market volatility, and regional risk exposure to guide sourcing strategies, investment decisions, and agricultural finance.",
    questions: [
      "Have cassava prices in Nigeria become more volatile in recent seasons?",
      "Which regions show the highest variability in yields, and what factors are associated with that?",
      "How do market price trends differ between surplus and deficit regions?",
      "Where are supply risks emerging for specific crops this season?"
    ]
  },
  {
    title: "Farmers, Cooperatives & Communities",
    category: CHAT_CATEGORIES.FARMERS,
    description: "Access clearer insights on changing conditions, such as rainfall patterns, market movements, and production trends, through trusted intermediaries and programs, rather than raw data.",
    questions: [
      "How has rainfall this season compared to what is normal for our area?",
      "How are crop yields in our region doing compared to recent years?",
      "How have market prices for our main crops changed recently?",
      "What risks should we be aware of based on recent conditions?"
    ]
  },
  {
    title: "Entrepreneurs & Ecosystem Builders",
    category: CHAT_CATEGORIES.AGRIBUSINESSES,
    description: "Identify market opportunities, validate ideas, and build more relevant solutions using reliable, localized insights on agriculture, climate, and economic trends, reducing guesswork and strengthening impact at scale.",
    questions: [
      "Have cassava prices in Nigeria become more volatile in recent seasons?",
      "Which regions show the highest variability in yields, and what factors are associated with that?",
      "How do market price trends differ between surplus and deficit regions?",
      "Where are supply risks emerging for specific crops this season?"
    ]
  }
];

const getShortCitationName = (text: string): string => {
  if (!text) return '';
  if (text.length <= 25) return text;
  
  const delimiters = [':', '.', ' - ', ' ('];
  for (const delimiter of delimiters) {
    const parts = text.split(delimiter);
    if (parts.length > 1) {
      const candidate = parts[0].trim();
      if (candidate.length > 0 && candidate.length <= 40) {
        return candidate;
      }
    }
  }
  
  return text.substring(0, 30) + '...';
};

function AcfBadge({ acf }: { acf: any }) {
  const [open, setOpen] = useState(false);
  if (!acf) return null;
  const bandLabel = acf.band_label || acf.band || 'Normal';

  return (
    <div className="relative inline-flex items-center gap-1.5 mt-4 mb-2">
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#166616]/10 dark:bg-[#166616]/20 text-xs font-medium text-[#166616] dark:text-[#9eff9c] border border-[#166616]/20 dark:border-[#9eff9c]/20">
        <div className="w-1.5 h-1.5 rounded-full bg-[#166616] dark:bg-[#9eff9c]" />
        <span>Confidence: {bandLabel}</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpen((prev) => !prev);
          }}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          className="inline-flex items-center focus:outline-none"
          aria-label="Confidence explanation"
        >
          <Info className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground cursor-pointer transition-colors" />
        </button>
      </div>

      {open && (acf.explanation || acf.score !== undefined) && (
        <div
          role="tooltip"
          className="absolute bottom-full left-0 mb-2 z-50 w-64 max-w-xs rounded-lg border border-neutral-200 bg-white p-3 text-xs text-neutral-800 shadow-lg dark:border-neutral-700 dark:bg-[#1f2022] dark:text-neutral-200 animate-in fade-in zoom-in-95"
        >
          {acf.explanation && <p className="leading-relaxed">{acf.explanation}</p>}
          {acf.score !== undefined && (
            <p className="mt-1.5 font-semibold text-neutral-500 dark:text-neutral-400">
              Score: {acf.score}/100
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function MessageFeedback({ messageId, initialFeedback }: { messageId: string, initialFeedback: any }) {
  const { toast } = useToast();
  const [feedback, setFeedback] = useState<any>(initialFeedback);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFeedback = async (score: 1 | 0) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const result = await submitMessageFeedback(messageId, score);
      setFeedback(result.feedback);
    } catch (e) {
      const msg = handleApiError(e);
      if (e instanceof ApiRequestError && e.status !== 503 && e.status !== 502) {
        // fail silently for validation/auth errors
      } else {
        toast.error(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button 
        onClick={() => handleFeedback(1)} 
        disabled={isSubmitting}
        className={`p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors ${feedback?.score === 1 ? 'text-[#166616] dark:text-[#9eff9c] bg-neutral-200 dark:bg-neutral-800' : 'text-neutral-500'}`}
      >
        <ThumbsUp className="w-4 h-4" />
      </button>
      <button 
        onClick={() => handleFeedback(0)} 
        disabled={isSubmitting}
        className={`p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors ${feedback?.score === 0 ? 'text-[#166616] dark:text-[#9eff9c] bg-neutral-200 dark:bg-neutral-800' : 'text-neutral-500'}`}
      >
        <ThumbsDown className="w-4 h-4" />
      </button>
    </div>
  );
}

function MessageArtifacts({ messageId, artifacts }: { messageId: string, artifacts: any[] }) {
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState<Record<string, boolean>>({});

  const handleDownload = async (artifactId: string) => {
    setIsDownloading(prev => ({ ...prev, [artifactId]: true }));
    try {
      const { url } = await getArtifactDownloadLink(messageId, artifactId);
      // Open the signed link straight away; it is not kept anywhere.
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {
      if (e instanceof ApiRequestError && e.status === 410) {
        toast.error('This file is no longer available. Ask ADZA to create the export again.');
      } else {
        toast.error(handleApiError(e));
      }
    } finally {
      setIsDownloading(prev => ({ ...prev, [artifactId]: false }));
    }
  };

  if (!artifacts || artifacts.length === 0) return null;
  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs font-semibold text-[#166616] dark:text-[#9eff9c]">Downloads</p>
      <div className="flex flex-wrap gap-2">
        {artifacts.map((a) => (
          <button
            key={a.id}
            onClick={() => handleDownload(a.id)}
            disabled={isDownloading[a.id]}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#26272b] hover:bg-neutral-50 dark:hover:bg-neutral-800 text-xs font-medium transition-colors disabled:opacity-50"
          >
            {isDownloading[a.id] ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>{a.filename}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const PERSPECTIVE_LABELS: Record<string, string> = {
  [CHAT_CATEGORIES.FARMERS]: 'Farmers, Cooperatives & Communities',
  [CHAT_CATEGORIES.GOVERNMENT]: 'Government & Public Institutions',
  [CHAT_CATEGORIES.RESEARCH]: 'Research & Academia',
  [CHAT_CATEGORIES.NGOS]: 'Foundations, NGOs & Development Partners',
  [CHAT_CATEGORIES.AGRIBUSINESSES]: 'Agribusinesses & Financial Institutions',
};

function PerspectiveDropdown({ 
  value, 
  onChange, 
  availablePerspectives 
}: { 
  value: string | null; 
  onChange: (val: string) => void; 
  availablePerspectives: string[] 
}) {
  const { theme } = useTheme();
  
  if (availablePerspectives.length <= 1) {
    const lockedValue = availablePerspectives[0] || 'Farmers';
    return (
      <div className={`text-[9px] sm:text-xs px-3 py-1.5 rounded-full border ${theme === 'dark' ? 'bg-[#26272b] border-neutral-700 text-neutral-400' : 'bg-neutral-100 border-neutral-200 text-neutral-500'} cursor-not-allowed opacity-80 flex items-center gap-1.5 min-w-0 max-w-full truncate`} title="Restricted to your subscribed plan">
        <Lock className="w-3.5 h-3.5 flex-shrink-0" />
        <span className="truncate">{PERSPECTIVE_LABELS[lockedValue] || lockedValue}</span>
      </div>
    );
  }

  return (
    <div className="relative min-w-0 max-w-[calc(100%-48px)] sm:max-w-none">
      <select
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className={`text-[9px] sm:text-xs rounded-full pl-3 pr-8 py-1.5 border outline-none cursor-pointer appearance-none w-full truncate ${
          theme === 'dark'
            ? 'bg-[#1e1f20] border-neutral-700 text-white focus:border-[#9eff9c]'
            : 'bg-[#FBFFFB] border-neutral-300 text-neutral-900 focus:border-[#166616]'
        }`}
      >
        <option value="" disabled>Select perspective</option>
        {availablePerspectives.map((p) => (
          <option key={p} value={p}>{PERSPECTIVE_LABELS[p] || p}</option>
        ))}
      </select>
      <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-50 flex-shrink-0" />
    </div>
  );
}

const USAGE_CREDITS_EXPLAINER = "Credits are used based on the length and detail of each question and answer. Short, simple questions use fewer credits; longer or more detailed ones use more.";

function UsageCreditsIndicator({ text, theme, className = '' }: { text: string; theme: string; className?: string }) {
  const [showTooltip, setShowTooltip] = useState(false);
  const isFullWidth = className.includes('w-full');

  return (
    <div className={`relative inline-flex items-center gap-1.5 ${className}`}>
      <div 
        className={`text-xs px-2 py-1 rounded-md flex items-center ${isFullWidth ? 'w-full justify-between' : ''} gap-1.5 cursor-help ${
          theme === 'dark' ? 'bg-[#2d2e2f] text-neutral-300' : 'bg-neutral-100 text-neutral-700'
        }`}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        onClick={() => setShowTooltip((prev) => !prev)}
      >
        <span>{text}</span>
        <Info className="h-3 w-3 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 flex-shrink-0" />
      </div>

      {showTooltip && (
        <div 
          role="tooltip"
          className={`absolute right-0 sm:right-0 top-full mt-2 z-50 w-[260px] max-w-[85vw] ${
            isFullWidth ? 'max-w-full' : ''
          } rounded-lg border border-neutral-200 bg-white p-2.5 text-xs text-neutral-700 shadow-lg dark:border-neutral-700 dark:bg-[#1f2022] dark:text-neutral-200`}
        >
          <p className="leading-relaxed">{USAGE_CREDITS_EXPLAINER}</p>
        </div>
      )}
    </div>
  );
}

function PhasedLoadingIndicator({ theme }: { theme: string }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  let loadingText = 'Searching sources...';
  if (seconds >= 7) {
    loadingText = 'Preparing your answer...';
  } else if (seconds >= 3) {
    loadingText = 'Analysing data...';
  }

  return (
    <div className="flex items-center gap-2">
      <Loader2 className="w-4 h-4 animate-spin text-[#166616] dark:text-[#9eff9c]" />
      <span className={`text-sm animate-pulse ${theme === 'dark' ? 'text-neutral-300' : 'text-neutral-600'}`}>
        {loadingText}
      </span>
    </div>
  );
}

function CopyButton({
  content,
  theme,
  tooltip = "Copy text",
  prominent = false,
}: {
  content: string;
  theme: string;
  tooltip?: string;
  prominent?: boolean;
}) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        toast.success('Copied to clipboard');
      } else {
        throw new Error('Clipboard API not available');
      }
    } catch (err) {
      console.error('Failed to copy text', err);
      // Fallback
      const textArea = document.createElement('textarea');
      textArea.value = content;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        toast.success('Copied to clipboard');
      } catch (e) {
        console.error('Fallback copy failed', e);
      }
      document.body.removeChild(textArea);
    }
  };

  const titleText = copied ? "Copied!" : tooltip;

  if (prominent) {
    return (
      <button
        onClick={handleCopy}
        type="button"
        title={titleText}
        aria-label={titleText}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all shadow-sm ${
          theme === 'dark'
            ? 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700 hover:text-white border border-neutral-700'
            : 'bg-white text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 border border-neutral-200'
        }`}
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-[#52CC52]" />
            <span className="text-[#52CC52]">Copied</span>
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5" />
            <span>Copy question</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      onClick={handleCopy}
      type="button"
      className={`p-1.5 rounded-md transition-colors flex items-center justify-center ${
        theme === 'dark' 
          ? 'text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800' 
          : 'text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100'
      }`}
      title={titleText}
      aria-label={titleText}
    >
      {copied ? <Check className="w-4 h-4 text-[#52CC52]" /> : <Copy className="w-4 h-4" />}
    </button>
  );
}

function ChatComposer({
  message,
  setMessage,
  onSubmit,
  isLoading,
  sendingDisabled,
  retryCountdown,
  ongoingCategory,
  setOngoingCategory,
  availablePerspectives,
  showGlow = false,
}: {
  message: string;
  setMessage: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  sendingDisabled: boolean;
  retryCountdown: number;
  ongoingCategory: string | null;
  setOngoingCategory: (val: string) => void;
  availablePerspectives: string[];
  showGlow?: boolean;
}) {
  const { theme } = useTheme();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isMultiline, setIsMultiline] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      const newHeight = Math.min(el.scrollHeight, isExpanded ? 600 : 200);
      el.style.height = `${newHeight}px`;
      
      // Calculate multiline (roughly > 1 line of text, assuming 24px line height + padding)
      setIsMultiline(el.scrollHeight > 44);
    }
  }, [message, isExpanded]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmit(e as any);
    }
  };

  return (
    <div className={`relative w-full transition-all duration-200 z-10 ${isExpanded ? 'scale-[1.02]' : ''}`}>
      <form onSubmit={onSubmit} className="relative w-full">
        {/* Glow behind the composer */}
        {showGlow && (
          <div 
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[110%] h-[180%] sm:w-[120%] sm:h-[250%] -z-10 pointer-events-none rounded-[100px] blur-2xl" 
            style={{
              background: 'radial-gradient(circle at center, rgba(82, 204, 82, 0.15) 0%, rgba(82, 204, 82, 0.08) 35%, rgba(246, 255, 246, 0.02) 65%, transparent 75%)'
            }}
          />
        )}
        
        <div className={`flex flex-col gap-2 rounded-[28px] border shadow-sm ${theme === 'dark' ? 'bg-[#1e1f20] border-white/[0.08]' : 'bg-white border-black/[0.08]'} p-3 focus-within:border-[#166616] transition-all`}>
          
          <div className="relative w-full">
            <textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about African agriculture..."
              className={`w-full bg-transparent resize-none border-none outline-none px-3 py-2 ${theme === 'dark' ? 'text-white placeholder:text-neutral-500' : 'text-neutral-900 placeholder:text-neutral-500'} ${isExpanded ? 'min-h-[320px]' : 'min-h-[44px]'} transition-[min-height] duration-300 ease-in-out`}
              disabled={sendingDisabled}
              rows={1}
            />
            {isMultiline && (
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className={`absolute top-2 right-2 p-1.5 rounded-full ${theme === 'dark' ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-400' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-500'} transition-colors`}
                title={isExpanded ? "Minimize" : "Expand"}
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            )}
          </div>

          <div className="w-full flex items-center justify-between gap-2 min-w-0 mt-1">
            <PerspectiveDropdown 
              value={ongoingCategory || (availablePerspectives.includes('Farmers') ? 'Farmers' : (availablePerspectives[0] || 'Farmers'))} 
              onChange={setOngoingCategory} 
              availablePerspectives={availablePerspectives} 
            />
            <button
              type="submit"
              disabled={!message.trim() || sendingDisabled || retryCountdown > 0}
              className="w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-full bg-[#166616] hover:bg-[#0f4d0f] text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
              title={retryCountdown > 0 ? `You can send again in ${retryCountdown} seconds` : 'Send message'}
              aria-label={retryCountdown > 0 ? `You can send again in ${retryCountdown} seconds` : 'Send message'}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : retryCountdown > 0 ? (
                <span className="text-xs font-semibold tabular-nums">{retryCountdown}</span>
              ) : (
                <ArrowUp className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function ChatScreenGemini({ onLogout, onSubscriptionRequired, onSubscriptionActivated, onboardingIncomplete, user }: ChatScreenProps) {
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();

  const [isMobileView, setIsMobileView] = useState(() => window.innerWidth < 768);
  const [desktopSidebarExpanded, setDesktopSidebarExpanded] = useState(() => window.innerWidth >= 768);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [chatList, setChatList] = useState<ChatListItem[]>([]);
  const [currentChat, setCurrentChat] = useState<ChatType | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [chatMenuOpenId, setChatMenuOpenId] = useState<string | null>(null);

  const [pinnedChatIds, setPinnedChatIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('ask-adza-pinned-chat-ids');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [archivedChatIds, setArchivedChatIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('ask-adza-archived-chat-ids');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [ongoingCategory, setOngoingCategory] = useState<string | null>(null);
  const [usageLimitReached, setUsageLimitReached] = useState(false);
  // AI_RATE_LIMITED cooldown: seconds left before the user can send again (0 means none).
  const [retryCountdown, setRetryCountdown] = useState(0);
  const retryDeadlineRef = useRef(0);
  const isCoolingDown = retryCountdown > 0;

  // Count down from a fixed deadline instead of subtracting 1 each tick, so the
  // number stays right when the browser slows timers in a background tab.
  useEffect(() => {
    if (!isCoolingDown) return;
    const timer = window.setInterval(() => {
      setRetryCountdown(Math.max(0, Math.ceil((retryDeadlineRef.current - Date.now()) / 1000)));
    }, 500);
    return () => window.clearInterval(timer);
  }, [isCoolingDown]);

  const [showUsageLimitNotice, setShowUsageLimitNotice] = useState(false);
  const [currentPlanType, setCurrentPlanType] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const [settingsTab, setSettingsTab] = useState<'general' | 'profile' | 'subscription' | 'security'>('general');
  const [themePreference, setThemePreference] = useState<'light' | 'dark' | 'system'>('system');
  const [footerMenuOpen, setFooterMenuOpen] = useState(false);
  const [helpMenuOpen, setHelpMenuOpen] = useState(false);
  const [reportBugOpen, setReportBugOpen] = useState(false);
  const [archivedChatsOpen, setArchivedChatsOpen] = useState(false);
  const [archivedChatRows, setArchivedChatRows] = useState<ChatListItem[]>([]);
  const [archivedChatsLoading, setArchivedChatsLoading] = useState(false);
  const [reportBugTitle, setReportBugTitle] = useState('');
  const [reportBugDescription, setReportBugDescription] = useState('');
  const [profileData, setProfileData] = useState<User | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [isSettingsSubmitting, setIsSettingsSubmitting] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState<CurrentSubscription | null>(null);
  const [subscriptionActiveStatus, setSubscriptionActiveStatus] = useState<boolean | null>(null);
  const [availablePlans, setAvailablePlans] = useState<SubscriptionPlan[]>([]);
  const [selectedUpgradePlan, setSelectedUpgradePlan] = useState('');
  const [selectedUpgradeBilling, setSelectedUpgradeBilling] = useState<BillingFrequency>('monthly');
  const [pendingUpgradePayment, setPendingUpgradePayment] = useState<PaymentUpgradeResponse | null>(null);
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);

  const [updateName, setUpdateName] = useState('');
  const [updateEmail, setUpdateEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [updateOrg, setUpdateOrg] = useState('');
  const [updateRole, setUpdateRole] = useState('');
  const [updateUsage, setUpdateUsage] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [isGoogleDeleteLoading, setIsGoogleDeleteLoading] = useState(false);
  const [confirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatMenuRef = useRef<HTMLDivElement>(null);
  const footerMenuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const previousIsMobileViewRef = useRef(isMobileView);

  const isDesktop = !isMobileView;
  const desktopSidebarWidthClass = desktopSidebarExpanded ? 'w-64' : 'w-[72px]';

  const subscriptionPlanType = String(subscriptionStatus?.planType || subscriptionStatus?.plan || '');
  const availablePerspectives = useMemo(() => {
    if (subscriptionPlanType === 'Free' || subscriptionPlanType === 'Integrated') {
      return Object.values(CHAT_CATEGORIES);
    }
    return [subscriptionPlanType];
  }, [subscriptionPlanType]);
  const subscriptionBillingFrequency = String(subscriptionStatus?.billingFrequency || 'monthly');
  const subscriptionPriceValue = subscriptionStatus?.price ?? subscriptionStatus?.currentPrice;
  const subscriptionPrice = typeof subscriptionPriceValue === 'number' ? subscriptionPriceValue : Number(subscriptionPriceValue);
  const subscriptionRenewalDate = subscriptionPlanType === 'Free' ? null : (subscriptionStatus?.renewalDate || subscriptionStatus?.currentPeriodEnd);
  const usageSummary = getLatestUsage(currentChat, subscriptionStatus);
  const usageSummaryText = formatUsageSummary(usageSummary);
  const sendingDisabled = isLoading || onboardingIncomplete || usageLimitReached;
  const upgradePlanContent = isPlanType(selectedUpgradePlan) ? PLAN_CONTENT[selectedUpgradePlan] : null;
  const upgradePlanOptions = useMemo(() => buildUpgradePlanOptions(availablePlans, Boolean(user.isGuest)), [availablePlans, user.isGuest]);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentChat?.messages]);

  useEffect(() => {
    if (isUsageAtLimit(usageSummary)) {
      setUsageLimitReached(true);
    } else if (usageSummary?.isUnlimited || (typeof usageSummary?.usageCreditsRemaining === 'number' && usageSummary.usageCreditsRemaining > 0)) {
      setUsageLimitReached(false);
    }
  }, [usageSummary]);

  useEffect(() => {
    const onResize = () => {
      const nextMobile = window.innerWidth < 768;
      const previousMobile = previousIsMobileViewRef.current;
      setIsMobileView(nextMobile);
      previousIsMobileViewRef.current = nextMobile;

      // When switching from mobile to desktop, ensure mobile drawer closes
      if (previousMobile && !nextMobile) {
        setMobileSidebarOpen(false);
        // Keep desktop sidebar visible (expanded by default)
        if (desktopSidebarExpanded === false && window.innerWidth >= 1024) {
          // optional: keep whatever state user chose; do nothing
        }
      }
    };

    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    localStorage.setItem('ask-adza-pinned-chat-ids', JSON.stringify(pinnedChatIds));
  }, [pinnedChatIds]);

  useEffect(() => {
    localStorage.setItem('ask-adza-archived-chat-ids', JSON.stringify(archivedChatIds));
  }, [archivedChatIds]);

  useEffect(() => {
    const storedPreference = localStorage.getItem('ask-adza-theme-preference');
    if (storedPreference === 'light' || storedPreference === 'dark' || storedPreference === 'system') {
      setThemePreference(storedPreference);
    }

    const requestedTab = sessionStorage.getItem('ask-adza-settings-tab');
    if (requestedTab === 'profile' || requestedTab === 'general' || requestedTab === 'subscription' || requestedTab === 'security') {
      setSettingsTab(requestedTab);
      setSettingsOpen(true);
      void loadProfileForSettings();
      void loadSubscriptionDetails().catch((err) => toast.error(handleApiError(err)));
      sessionStorage.removeItem('ask-adza-settings-tab');
    }
  }, []);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (chatMenuRef.current && !chatMenuRef.current.contains(event.target as Node)) {
        setChatMenuOpenId(null);
      }
      if (footerMenuRef.current && !footerMenuRef.current.contains(event.target as Node)) {
        setFooterMenuOpen(false);
      }
    };

    const onEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setChatMenuOpenId(null);
        setFooterMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  // Load chat list on mount
  useEffect(() => {
    loadChatList();
  }, []);

  useEffect(() => {
    const loadSubscription = async () => {
      try {
        const subscription = await getCurrentSubscription();
        setCurrentPlanType(subscription.planType ?? null);
        setSubscriptionStatus(subscription);
      } catch (err) {
        console.error('Failed to load subscription details:', err);
      }
    };

    void loadSubscription();
  }, []);

  const loadChatList = async () => {
    try {
      setIsLoadingChats(true);
      const chats = await getAllChats();
      setChatList(chats);
    } catch (err) {
      console.error('Failed to load chats:', err);
      toast.error(handleApiError(err));
    } finally {
      setIsLoadingChats(false);
    }
  };

  const loadChat = async (chatId: string) => {
    try {
      
      const chat = await getChat(chatId);
      setCurrentChat(chat);
      setOngoingCategory(chat.category);
    } catch (err) {
      console.error('Failed to load chat:', err);
      toast.error(handleApiError(err));
    }
  };

  const handleChatSelect = (chatId: string) => {
    loadChat(chatId);

    if (isMobileView) {
      setMobileSidebarOpen(false);
    }
  };

  const createNewChat = () => {
    if (onboardingIncomplete) return;
    setCurrentChat(null);

    setOngoingCategory(null);
    if (isMobileView) setMobileSidebarOpen(false);
  };

  const handleDeleteChat = async (chatId: string) => {
    if (!confirm('Are you sure you want to delete this conversation?')) {
      return;
    }

    try {
      await deleteChatApi(chatId);
      setChatList(prev => prev.filter(chat => chat.id !== chatId));
      setPinnedChatIds(prev => prev.filter(id => id !== chatId));
      setArchivedChatIds(prev => prev.filter(id => id !== chatId));

      if (currentChat?.id === chatId) {
        setCurrentChat(null);
      }
    } catch (err) {
      console.error('Failed to delete chat:', err);
      toast.error(handleApiError(err));
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (onboardingIncomplete || !message.trim() || isLoading || usageLimitReached || isCoolingDown) {
      if (usageLimitReached) setShowUsageLimitNotice(true);
      return;
    }

    const userMessage = message.trim();
    setMessage('');
    setIsLoading(true);
    

    const effectivePerspective = ongoingCategory || availablePerspectives[0] || 'Farmers';

    // Optimistically update UI to show user query immediately
    const tempMessage = {
      id: `temp-${Date.now()}`,
      chatId: currentChat?.id || 'new',
      role: 'user' as const,
      content: userMessage,
      metadata: null,
      createdAt: new Date().toISOString()
    };
    setCurrentChat(prev => prev ? {
      ...prev,
      messages: [...(prev.messages || []), tempMessage]
    } : {
      id: 'temp',
      title: 'New Chat',
      category: null,
      userId: 'temp',
      createdAt: new Date().toISOString(),
      messages: [tempMessage]
    });

    try {
      const allowPerspectiveOverrides = true;

      if (!currentChat) {
        // Create new chat
        const newChat = await createChat({
          message: userMessage,
          ...(allowPerspectiveOverrides && effectivePerspective ? { perspective: effectivePerspective as ChatCategory } : {})
        });

        setCurrentChat(newChat);
        if (newChat.usage) {
          setSubscriptionStatus((prev) => ({ ...(prev ?? {}), usage: newChat.usage }));
          if (isUsageAtLimit(newChat.usage)) {
            setUsageLimitReached(true);
            setShowUsageLimitNotice(true);
          } else if (newChat.usage.isUnlimited || (newChat.usage.usageCreditsRemaining ?? 1) > 0) {
            setUsageLimitReached(false);
          }
        }
        setChatList(prev => [
          {
            id: newChat.id,
            title: newChat.title,
            category: newChat.category,
            createdAt: newChat.createdAt
          },
          ...prev
        ]);
      } else {
        // Send message to existing chat
        const updatedChat = await sendMessage(currentChat.id, {
          message: userMessage,
          ...(allowPerspectiveOverrides && effectivePerspective ? { perspective: effectivePerspective as ChatCategory } : {})
        });
        setCurrentChat(updatedChat);
        if (updatedChat.usage) {
          setSubscriptionStatus((prev) => ({ ...(prev ?? {}), usage: updatedChat.usage }));
          if (isUsageAtLimit(updatedChat.usage)) {
            setUsageLimitReached(true);
            setShowUsageLimitNotice(true);
          } else if (updatedChat.usage.isUnlimited || (updatedChat.usage.usageCreditsRemaining ?? 1) > 0) {
            setUsageLimitReached(false);
          }
        }

        // Update chat list title if it changed
        setChatList(prev => prev.map(chat =>
          chat.id === updatedChat.id
            ? { ...chat, title: updatedChat.title }
            : chat
        ));
      }
    } catch (err) {
      console.error('Failed to send message:', err);
      if (isAiServiceError(err)) {
        // The question wasn't answered or charged: take it out of the thread and put it back
        // in the input so the user can send it again.
        setCurrentChat(prev => {
          if (!prev || prev.id === 'temp') return null;
          return { ...prev, messages: (prev.messages || []).filter(m => m.id !== tempMessage.id) };
        });
        setMessage(userMessage);
        if (err.code === 'AI_RATE_LIMITED' && err.retryAfter && err.retryAfter > 0) {
          retryDeadlineRef.current = Date.now() + err.retryAfter * 1000;
          setRetryCountdown(Math.ceil(err.retryAfter));
        }
        toast.error(err.message);
        return;
      }
      if (isMonthlyUsageLimitError(err)) {
        if (err.usage) setSubscriptionStatus((prev) => ({ ...(prev ?? {}), usage: err.usage }));
        setUsageLimitReached(true);
        setShowUsageLimitNotice(true);
        
        return;
      }
      const message = handleApiError(err);
      if (message.toLowerCase().includes('subscription') || message.includes('402')) {
        onSubscriptionRequired();
        return;
      }
      toast.error(message);
    } finally {
      setIsLoading(false);

    }
  };



  const handleViewPlans = () => {
    window.location.href = '/pricing';
  };

  const loadProfileForSettings = async () => {
    try {
      setIsProfileLoading(true);
      const data = await getCurrentUser();
      setProfileData(data);
      setUpdateName(data.name || '');
      setUpdateEmail(data.email || '');
      setUpdateOrg(data.organization || '');
      setUpdateRole(data.profession || (data as any).role || '');
      setUpdateUsage(data.intendedUsage || '');
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setIsProfileLoading(false);
    }
  };

  const loadSubscriptionDetails = async () => {
    const [current, active, plans] = await Promise.all([getCurrentSubscription(), isSubscriptionActive(), getSubscriptionPlans(getCurrencyForCountry(user.country))]);
    setSubscriptionStatus(current);
    setCurrentPlanType(String(current.planType || current.plan || ''));
    setSubscriptionActiveStatus(active.isActive);
    setAvailablePlans(plans);
  };

  const openSettings = () => {
    setSettingsOpen(true);
    setSettingsTab('general');
    setPendingUpgradePayment(null);
    setFooterMenuOpen(false);
    void loadProfileForSettings();
    void loadSubscriptionDetails().catch((err) => toast.error(handleApiError(err)));
  };

  const handleUpgrade = async () => {
    if (!selectedUpgradePlan) return;
    try {
      setIsSettingsSubmitting(true);
      setPendingUpgradePayment(null);
      const planType = normalizeUpgradePlanType(selectedUpgradePlan);
      if (!planType) throw new Error('Please select a valid subscription plan.');
      const response = await upgradeSubscription(planType, selectedUpgradeBilling);
      if (response.status === 'updated' || !response.clientSecret) {
        const planName = response.subscription?.planName || (planType ? PLAN_CONTENT[planType]?.displayName || `${planType} Plan` : selectedUpgradePlan);
        const subPrice = response.subscription?.price !== undefined && response.subscription?.price !== null ? Number(response.subscription.price) : NaN;
        const price = Number.isFinite(subPrice) ? formatCurrency(subPrice) : (upgradePlanContent ? formatCurrency(upgradePlanContent.pricing[selectedUpgradeBilling]) : '');
        const renewalDate = (response.subscription?.currentPeriodEnd || response.subscription?.renewalDate)
          ? new Date(response.subscription.currentPeriodEnd || response.subscription.renewalDate!).toLocaleDateString()
          : 'the next billing cycle';
        const msg = isGuest
          ? `You're now on ${planName}.`
          : price
            ? `You're now on ${planName}. Your next bill of ${price} is on ${renewalDate}.`
            : `You're now on ${planName}. Your next renewal date is ${renewalDate}.`;
        toast.success(msg);
        await loadSubscriptionDetails();
      } else if (response.status === 'pending_payment' && response.clientSecret && response.paymentIntentId) {
        setPendingUpgradePayment(response);
          if (response.publishableKey) {
            setStripePromise(loadStripe(response.publishableKey, {
              developerTools: {
                assistant: {
                  enabled: false,
                },
              },
            }));
          }
        toast.success(response.message || 'Confirm payment to complete this subscription change.');
        return;
      }
      setSelectedUpgradePlan('');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setIsSettingsSubmitting(false);
    }
  };


  const handleCancelPlan = async () => {
    if (!confirm('Cancel your Ask ADZA subscription?')) return;
    try {
      setIsSettingsSubmitting(true);
      const previousStatus = subscriptionStatus?.status;
      const response = await cancelSubscription();
      const accessNote = previousStatus === 'past_due'
        ? ' Because the subscription was past due, access ends immediately.'
        : ' Access continues until the current expiry date.';
      toast.success(`${response.message || 'Subscription cancellation requested.'}${accessNote}`);
      await loadSubscriptionDetails();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setIsSettingsSubmitting(false);
    }
  };

  const handleThemePreferenceChange = (preference: 'light' | 'dark' | 'system') => {
    setThemePreference(preference);
    localStorage.setItem('ask-adza-theme-preference', preference);

    const targetTheme = preference === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      : preference;

    if (targetTheme !== theme) {
      toggleTheme();
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload: { name?: string; email?: string; organization?: string; profession?: string; intendedUsage?: string } = {};
    if (updateName.trim()) payload.name = updateName.trim();
    if (updateEmail.trim() && updateEmail.trim().toLowerCase() !== profileData?.email?.toLowerCase()) {
      payload.email = updateEmail.trim();
    }
    if (updateOrg.trim()) payload.organization = updateOrg.trim();
    if (updateRole.trim()) payload.profession = updateRole.trim();
    if (updateUsage.trim()) payload.intendedUsage = updateUsage.trim();

    if (Object.keys(payload).length === 0) {
      toast.error('Please provide at least one field to update.');
      return;
    }

    try {
      setIsSettingsSubmitting(true);
      const updatedUser = await updateUserProfile(payload);
      setProfileData(updatedUser);

      if (updatedUser.emailChangePending) {
        toast.info(updatedUser.message || `Confirmation sent to ${updatedUser.pendingEmail || payload.email}. Your address changes once you confirm it from that inbox.`);
        setUpdateEmail(updatedUser.email || profileData?.email || '');
      } else {
        toast.success(updatedUser.message || 'Profile updated successfully.');
        setUpdateEmail(updatedUser.email || '');
      }
    } catch (err) {
      toast.error(handleApiError(err));
      void loadProfileForSettings();
    } finally {
      setIsSettingsSubmitting(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword.trim()) {
      toast.error('Please enter a new password.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(newPassword)) {
      toast.error('Password must be at least 8 characters long and include an uppercase letter, lowercase letter, and number.');
      return;
    }
    try {
      setIsSettingsSubmitting(true);
      await updateUserProfile({ password: newPassword });
      toast.success('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setIsSettingsSubmitting(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!deletePassword.trim()) {
      toast.error('Please enter your password to delete your account.');
      return;
    }

    try {
      setIsSettingsSubmitting(true);
      await deleteUserAccount(deletePassword.trim());
      localStorage.clear();
      sessionStorage.clear();
      window.location.href = '/?deleted=true';
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setIsSettingsSubmitting(false);
    }
  };

  const handleDeleteAccountWithGoogle = async (credential: string) => {
    if (isGoogleDeleteLoading) return;

    try {
      setIsGoogleDeleteLoading(true);
      await deleteGoogleUserAccount(credential);
      localStorage.clear();
      sessionStorage.clear();
      window.location.href = '/?deleted=true';
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setIsGoogleDeleteLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutApi();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setLogoutConfirmOpen(false);
      onLogout();
    }
  };

  // Get user's first name for greeting
  const userName = user.name ? user.name.split(' ')[0] : 'there';
  const userInitial = user.name?.trim()?.charAt(0)?.toUpperCase() || 'U';
  const userFullName = user.name?.trim() || 'User';
  // guests can't change email or password, or delete the account.
  const isGuest = Boolean(user.isGuest);
  const userAvatarUrl = (user as User & { image?: string; avatarUrl?: string }).image
    || (user as User & { image?: string; avatarUrl?: string }).avatarUrl;

  const visibleChats = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const filtered = chatList.filter((chat) => {
      if (archivedChatIds.includes(chat.id)) return false;
      if (!normalizedQuery) return true;
      return chat.title.toLowerCase().includes(normalizedQuery);
    });

    return filtered.sort((a, b) => {
      const aPinned = pinnedChatIds.includes(a.id);
      const bPinned = pinnedChatIds.includes(b.id);
      if (aPinned !== bPinned) return aPinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [chatList, archivedChatIds, pinnedChatIds, searchQuery]);
  const archivedChats = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return chatList.filter((chat) => {
      const archived = chat.archived || archivedChatIds.includes(chat.id);
      if (!archived) return false;
      return !normalizedQuery || chat.title.toLowerCase().includes(normalizedQuery);
    });
  }, [chatList, archivedChatIds, searchQuery]);

  const handleRenameChat = async (chatId: string) => {
    const targetChat = chatList.find((chat) => chat.id === chatId);
    if (!targetChat) return;
    const nextTitle = prompt('Rename chat', targetChat.title)?.trim();
    if (!nextTitle || nextTitle === targetChat.title) return;

    try {
      await updateChatTitle(chatId, { title: nextTitle });
      setChatList((prev) => prev.map((chat) => (chat.id === chatId ? { ...chat, title: nextTitle } : chat)));
      if (currentChat?.id === chatId) {
        setCurrentChat((prev) => (prev ? { ...prev, title: nextTitle } : prev));
      }
    } catch (err) {
      console.error('Failed to rename chat:', err);
      toast.error(handleApiError(err));
    }
  };

  const togglePin = (chatId: string) => {
    setPinnedChatIds((prev) => (prev.includes(chatId) ? prev.filter((id) => id !== chatId) : [chatId, ...prev]));
  };

  const handleArchive = async (chatId: string) => {
    try {
      await archiveChat(chatId);
      setArchivedChatIds((prev) => (prev.includes(chatId) ? prev : [chatId, ...prev]));
      setChatList((prev) => prev.filter((chat) => chat.id !== chatId));
      if (currentChat?.id === chatId) {
        setCurrentChat(null);
      }
    } catch (err) {
      console.error('Failed to archive chat:', err);
      toast.error(handleApiError(err));
    }
  };
  const handleUnarchive = async (chatId: string) => {
    try {
      await unarchiveChat(chatId);
      setArchivedChatIds((prev) => prev.filter((id) => id !== chatId));
      setChatList((prev) => prev.map((chat) => (chat.id === chatId ? { ...chat, archived: false } : chat)));
    } catch (err) {
      toast.error(handleApiError(err));
    }
  };

  const loadArchivedChats = async () => {
    try {
      setArchivedChatsLoading(true);
      const chats = await getAllChats(true);
      setArchivedChatRows(chats.filter((chat) => chat.archived === true));
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setArchivedChatsLoading(false);
    }
  };

  const handleShareChat = async (chatId: string) => {
    try {
      const shared = await shareChat(chatId);
      const frontendShareUrl = `${window.location.origin}/share/${shared.shareToken}`;
      await navigator.clipboard.writeText(frontendShareUrl);
      
      toast.success('Share link copied to clipboard');
    } catch (err) {
      console.error('Failed to share chat:', err);
      toast.error(handleApiError(err));
    }
  };

  return (
    <div className={`min-h-screen flex ${theme === 'dark' ? 'bg-[#131314]' : 'bg-white'}`}>
      {/* Mobile backdrop */}
      {isMobileView && mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden pointer-events-none"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 z-50 h-[100dvh] transition-all duration-300 ${
          isMobileView ? 'w-64' : desktopSidebarWidthClass
        } ${theme === 'dark' ? 'bg-[#1e1f20] border-r border-neutral-800' : 'bg-[#FBFFFB] border-r border-neutral-200'} ${
          isMobileView ? (mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full') : 'translate-x-0'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-full flex flex-col overflow-hidden">
          {/* Sidebar Header */}
          <div className="p-4 space-y-2 shrink-0">
            <div className="flex items-center justify-between mb-4">
              <div 
                className="flex items-center gap-2 min-w-0 cursor-pointer hover:opacity-80 transition-opacity" 
                onClick={createNewChat} 
                role="button" 
                aria-label="Start new chat"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); createNewChat(); } }}
              >
                <div className="w-10 h-10 flex-shrink-0 rounded-lg flex items-center justify-center">
                  <img
  src="/OpenTrace-Favicon.png"
  alt="Ask ADZA"
  className="w-9 h-9 object-contain"
/>
                </div>
                {(desktopSidebarExpanded || isMobileView) ? (
  <div className="leading-tight min-w-0">
    <div className={`text-sm font-medium truncate ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
      Ask ADZA
    </div>
    <div className={`text-[9px] truncate ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-400'}`}>
      By OpenTrace Africa
    </div>
  </div>
) : null}
              </div>

              {/* Only ONE collapse/expand control on desktop (here) */}
              {isDesktop && (
                <button
                  onClick={() => setDesktopSidebarExpanded((prev) => !prev)}
                  className={`p-1.5 rounded-md ${theme === 'dark' ? 'hover:bg-[#2d2e2f] text-neutral-300' : 'hover:bg-neutral-200 text-neutral-700'}`}
                  title={desktopSidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
                >
                  {desktopSidebarExpanded ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
                </button>
              )}
              {isMobileView && (
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  aria-label="Close sidebar"
                  className={`p-1.5 rounded-md ${theme === 'dark' ? 'hover:bg-[#2d2e2f] text-neutral-300' : 'hover:bg-neutral-200 text-neutral-700'}`}
                  title="Close sidebar"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>


            {isMobileView && usageSummary && (
              <div className="mb-3 mx-1">
                <UsageCreditsIndicator text={usageSummaryText} theme={theme} className="w-full" />
              </div>
            )}

            <Button
              onClick={createNewChat}
              disabled={onboardingIncomplete}
              className={`w-full ${(desktopSidebarExpanded || isMobileView) ? 'justify-start' : 'justify-center'} gap-2 ${
                theme === 'dark' ? 'bg-[#2d2e2f] hover:bg-[#3a3b3c] text-white' : 'bg-white hover:bg-neutral-100 text-neutral-900'
              } border ${theme === 'dark' ? 'border-neutral-700' : 'border-neutral-300'}`}
              title="New chat"
            >
              <Plus className="w-4 h-4" />
              {(desktopSidebarExpanded || isMobileView) && 'New chat'}
            </Button>

            {(desktopSidebarExpanded || isMobileView) ? (
              <div className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
                theme === 'dark' ? 'border-neutral-700 bg-[#2d2e2f]' : 'border-neutral-300 bg-white'
              }`}>
                <Search className={`w-4 h-4 ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`} />
                <input
                  ref={searchInputRef}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search chats"
                  disabled={onboardingIncomplete}
                  className={`w-full bg-transparent text-sm outline-none ${
                    theme === 'dark' ? 'text-white placeholder:text-neutral-500' : 'text-neutral-900 placeholder:text-neutral-500'
                  }`}
                />
              </div>
            ) : (
              <button
                onClick={() => {
                  setDesktopSidebarExpanded(true);
                  setTimeout(() => searchInputRef.current?.focus(), 50);
                }}
                className={`w-full p-2 rounded-lg border flex justify-center ${
                  theme === 'dark' ? 'border-neutral-700 bg-[#2d2e2f] text-neutral-300 hover:bg-[#3a3b3c]' : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100'
                }`}
                title="Search chats"
              >
                <Search className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Chat History */}
          <div className="flex-1 min-h-0 overflow-y-auto px-2">
            {(desktopSidebarExpanded || isMobileView) && (
              <div className={`text-xs px-3 py-2 ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-600'}`}>Recent</div>
            )}

            {isLoadingChats ? (
              <div className="flex justify-center py-4">
                <Loader2 className={`w-5 h-5 animate-spin ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-400'}`} />
              </div>
            ) : (
              <div className="space-y-1">
                {visibleChats.map((chat) => (
                  <div
                    key={chat.id}
                    onClick={() => handleChatSelect(chat.id)}
                    className={`w-full text-left px-2 py-2 rounded-lg text-sm flex items-center justify-between group transition-colors cursor-pointer relative ${
                      currentChat?.id === chat.id
                        ? theme === 'dark' ? 'bg-[#2d2e2f] text-white' : 'bg-white text-neutral-900'
                        : theme === 'dark' ? 'text-neutral-300 hover:bg-[#2d2e2f]' : 'text-neutral-700 hover:bg-white'
                    }`}
                  >
                    <div className={`flex items-center gap-2 flex-1 min-w-0 ${!(desktopSidebarExpanded || isMobileView) ? 'justify-center' : ''}`}>
                      <MessageSquare className="w-4 h-4 flex-shrink-0" />
                      {(desktopSidebarExpanded || isMobileView) && <span className="truncate">{chat.title}</span>}
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setChatMenuOpenId((prev) => (prev === chat.id ? null : chat.id));
                      }}
                      className={`p-1 rounded transition-opacity ${(desktopSidebarExpanded || isMobileView) ? 'opacity-0 group-hover:opacity-100' : ''} ${
                        theme === 'dark' ? 'hover:bg-[#3a3b3c]' : 'hover:bg-neutral-200'
                      }`}
                      title="Chat actions"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {chatMenuOpenId === chat.id && (desktopSidebarExpanded || isMobileView) && (
                      <div
                        ref={chatMenuRef}
                        className={`absolute right-2 top-9 z-50 min-w-[160px] rounded-lg border shadow-lg p-1 ${
                          theme === 'dark' ? 'bg-[#2d2e2f] border-neutral-700' : 'bg-white border-neutral-200'
                        }`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          className="w-full px-2 py-1.5 rounded text-left text-sm flex items-center gap-2 hover:bg-neutral-500/10"
                          onClick={async () => { await handleShareChat(chat.id); setChatMenuOpenId(null); }}
                        >
                          <Share2 className="w-3.5 h-3.5" /> Share
                        </button>
                        <button
                          className="w-full px-2 py-1.5 rounded text-left text-sm flex items-center gap-2 hover:bg-neutral-500/10"
                          onClick={() => { handleRenameChat(chat.id); setChatMenuOpenId(null); }}
                        >
                          <Pencil className="w-3.5 h-3.5" /> Rename
                        </button>
                        <button
                          className="w-full px-2 py-1.5 rounded text-left text-sm flex items-center gap-2 hover:bg-neutral-500/10"
                          onClick={() => { togglePin(chat.id); setChatMenuOpenId(null); }}
                        >
                          <Pin className="w-3.5 h-3.5" /> {pinnedChatIds.includes(chat.id) ? 'Unpin' : 'Pin'}
                        </button>
                        <button
                          className="w-full px-2 py-1.5 rounded text-left text-sm flex items-center gap-2 hover:bg-neutral-500/10"
                          onClick={async () => { await handleArchive(chat.id); setChatMenuOpenId(null); }}
                        >
                          <Archive className="w-3.5 h-3.5" /> Archive
                        </button>
                        <button
                          className="w-full px-2 py-1.5 rounded text-left text-sm flex items-center gap-2 text-red-500 hover:bg-red-500/10"
                          onClick={() => { handleDeleteChat(chat.id); setChatMenuOpenId(null); }}
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {(desktopSidebarExpanded || isMobileView) && archivedChats.length > 0 && (
              <>
                <div className={`text-xs px-3 py-2 mt-3 ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-600'}`}>Archived chats</div>
                <div className="space-y-1">
                  {archivedChats.map((chat) => (
                    <div key={chat.id} className={`w-full px-2 py-2 rounded-lg text-sm flex items-center justify-between ${theme === 'dark' ? 'text-neutral-400 bg-[#2d2e2f]' : 'text-neutral-700 bg-neutral-100'}`}>
                      <button className="truncate text-left flex-1" onClick={() => handleChatSelect(chat.id)}>{chat.title}</button>
                      <button className="text-xs text-[#166616]" onClick={() => handleUnarchive(chat.id)}>Unarchive</button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Sidebar Footer */}
          <div className={`p-3 border-t ${theme === 'dark' ? 'border-neutral-800' : 'border-neutral-200'} shrink-0`}>
            <div className="relative" ref={footerMenuRef}>
              {footerMenuOpen && (
                <div
                  className={`absolute bottom-full left-0 mb-2 w-[220px] rounded-xl border p-1 shadow-lg z-50 ${
                    theme === 'dark' ? 'bg-[#2d2e2f] border-neutral-700' : 'bg-white border-neutral-200'
                  }`}
                >
                  <button
                    type="button"
                    aria-label="Open settings"
                    onClick={openSettings}
                    className={`w-full px-3 py-2 rounded-lg text-left text-sm flex items-center gap-2 transition-colors ${
                      theme === 'dark' ? 'text-neutral-200 hover:bg-[#3a3b3c]' : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    <Settings className="w-4 h-4" />
                    Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setArchivedChatsOpen(true);
                      setFooterMenuOpen(false);
                      void loadArchivedChats();
                    }}
                    className={`w-full px-3 py-2 rounded-lg text-left text-sm flex items-center gap-2 transition-colors ${
                      theme === 'dark' ? 'text-neutral-200 hover:bg-[#3a3b3c]' : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    <ArchiveRestore className="w-4 h-4" />
                    Archived chats
                  </button>
                  <button
                    type="button"
                    aria-label="Toggle help submenu"
                    onClick={() => {
                      setHelpMenuOpen((prev) => !prev);
                    }}
                    className={`w-full px-3 py-2 rounded-lg text-left text-sm flex items-center gap-2 transition-colors ${
                      theme === 'dark' ? 'text-neutral-200 hover:bg-[#3a3b3c]' : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4" />
                    <span className="flex-1">Help</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${helpMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {helpMenuOpen && (
                    <div className="pl-3 pr-1 pb-1 space-y-1">
                      <button
                        type="button"
                        aria-label="Open help center in new tab"
                        onClick={() => {
                          window.open('https://opentrace.africa/knowledge-center/', '_blank', 'noopener,noreferrer');
                          setFooterMenuOpen(false);
                          setHelpMenuOpen(false);
                        }}
                        className={`w-full px-3 py-2 rounded-lg text-left text-sm flex items-center gap-2 transition-colors ${
                          theme === 'dark' ? 'text-neutral-300 hover:bg-[#3a3b3c]' : 'text-neutral-700 hover:bg-neutral-100'
                        }`}
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                        Help Center
                      </button>
                      <button
                        type="button"
                        aria-label="Open privacy policy in new tab"
                        onClick={() => {
                          window.open('https://opentrace.africa/policies', '_blank', 'noopener,noreferrer');
                          setFooterMenuOpen(false);
                          setHelpMenuOpen(false);
                        }}
                        className={`w-full px-3 py-2 rounded-lg text-left text-sm flex items-center gap-2 transition-colors ${
                          theme === 'dark' ? 'text-neutral-300 hover:bg-[#3a3b3c]' : 'text-neutral-700 hover:bg-neutral-100'
                        }`}
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                        Privacy
                      </button>
                      <button
                        type="button"
                        aria-label="Open report bug modal"
                        onClick={() => {
                          setReportBugOpen(true);
                          setFooterMenuOpen(false);
                          setHelpMenuOpen(false);
                        }}
                        className={`w-full px-3 py-2 rounded-lg text-left text-sm flex items-center gap-2 transition-colors ${
                          theme === 'dark' ? 'text-neutral-300 hover:bg-[#3a3b3c]' : 'text-neutral-700 hover:bg-neutral-100'
                        }`}
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                        Report a bug
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    aria-label="Sign out"
                    onClick={() => {
                      setLogoutConfirmOpen(true);
                      setFooterMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-sm flex items-center gap-2 transition-colors text-red-500 hover:bg-red-500/10"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              )}

              <button
                type="button"
                aria-label="Open user menu"
                onClick={() => setFooterMenuOpen((prev) => !prev)}
                className={`w-full rounded-xl px-2 py-2 text-left transition-colors flex items-center gap-2 ${
                  theme === 'dark' ? 'hover:bg-[#2d2e2f] text-neutral-200' : 'hover:bg-neutral-100 text-neutral-700'
                }`}
              >
                {userAvatarUrl ? (
                  <img src={userAvatarUrl} alt={userFullName} className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#166616]/80 text-white text-sm flex items-center justify-center flex-shrink-0">
                    {userInitial}
                  </div>
                )}
                {(desktopSidebarExpanded || isMobileView) && (
                  <>
                    <span className="truncate text-sm flex-1">{userFullName}</span>
                    <ChevronDown className={`w-4 h-4 flex-shrink-0 transition-transform ${footerMenuOpen ? 'rotate-180' : ''}`} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div
        className="flex-1 flex flex-col min-w-0"
        style={!isMobileView ? { marginLeft: desktopSidebarExpanded ? 256 : 72 } : undefined}
      >
        {/* Header */}
        <header className={`${theme === 'dark' ? 'bg-[#1e1f20] border-b border-neutral-800' : 'bg-white border-b border-neutral-200'} sticky top-0 z-10`}>
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {/* Header Menu: mobile drawer toggle ONLY. */}
              {isMobileView && (
                <button
                  onClick={() => setMobileSidebarOpen((prev) => !prev)}
                  className={`p-2 shrink-0 rounded-lg ${theme === 'dark' ? 'hover:bg-[#2d2e2f]' : 'hover:bg-neutral-100'}`}
                  title="Open menu"
                >
                  <Menu className={`w-5 h-5 ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`} />
                </button>
              )}

              <h1 className={`text-sm sm:text-base font-medium truncate ${theme === 'dark' ? 'text-zinc-300' : 'text-gray-700'}`}>
                {currentChat?.title || getFullPlanName(subscriptionPlanType || 'Free')}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!isMobileView && usageSummary && (
                <UsageCreditsIndicator text={usageSummaryText} theme={theme} />
              )}

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-lg ${theme === 'dark' ? 'hover:bg-[#2d2e2f]' : 'hover:bg-neutral-100'}`}
              title="Toggle theme"
            >
              {theme === 'light' ? (
                <Moon className="w-5 h-5 text-neutral-900" />
              ) : (
                <Sun className="w-5 h-5 text-white" />
              )}
            </button>
            </div>
          </div>
        </header>

        {usageLimitReached && showUsageLimitNotice && (
          <div className="px-4 py-4">
            <div className={`mx-auto max-w-3xl rounded-3xl border p-5 shadow-sm ${theme === 'dark' ? 'border-neutral-800 bg-[#1e1f20] text-white' : 'border-neutral-200 bg-[#FBFFFB] text-neutral-900'}`}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#166616]/10 text-[#166616] dark:bg-[#9eff9c]/10 dark:text-[#9eff9c]">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#166616] dark:text-[#9eff9c]">Ask ADZA Free plan</p>
                    <h2 className="text-lg font-semibold">{MONTHLY_USAGE_LIMIT_TITLE}</h2>
                    <p className={`text-sm leading-6 ${theme === 'dark' ? 'text-neutral-300' : 'text-neutral-600'}`}>{MONTHLY_USAGE_LIMIT_DESCRIPTION}</p>
                    <p className={`text-xs ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>Usage resets monthly based on your billing cycle.</p>
                    {usageSummary && <p className={`text-xs ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>Current usage: <span className="font-medium">{usageSummaryText}</span></p>}
                  </div>
                </div>
                <button type="button" onClick={() => setShowUsageLimitNotice(false)} className={`self-start rounded-full p-1.5 transition-colors ${theme === 'dark' ? 'text-neutral-400 hover:bg-white/10 hover:text-white' : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900'}`} aria-label="Dismiss usage limit message">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Button type="button" onClick={handleViewPlans} className="bg-[#166616] text-white hover:bg-[#115411]">
                  View Plans <ArrowUpRight className="ml-2 h-4 w-4" />
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowUsageLimitNotice(false)} className={theme === 'dark' ? 'border-neutral-700 text-neutral-100 hover:bg-white/10' : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'}>
                  Maybe later
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Chat Area */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-5xl mx-auto px-4 py-8">
            {!currentChat || currentChat.messages?.length === 0 ? (
              // Empty State
              <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8">
                <div className="text-center space-y-3">
                  <h2 className={`text-4xl sm:text-5xl font-medium tracking-tight ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#166616] to-[#52CC52]">Hello, {userName}</span>
                  </h2>
                  <p className={`text-lg sm:text-xl ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                    How can ADZA assist your agricultural operations today?
                  </p>
                </div>

                <div className="w-full max-w-3xl px-4">
                  <ChatComposer
                    message={message}
                    setMessage={setMessage}
                    onSubmit={handleSendMessage}
                    isLoading={isLoading}
                    sendingDisabled={sendingDisabled}
                    retryCountdown={retryCountdown}
                    ongoingCategory={ongoingCategory}
                    setOngoingCategory={(val) => setOngoingCategory(val)}
                    availablePerspectives={availablePerspectives}
                    showGlow={true}
                  />
                  
                </div>
              </div>
            ) : (
              // Conversation View
              <div className="space-y-6 pb-32">
                {currentChat.messages?.map((msg, index) => (
                  <div
                    key={msg.id || index}
                    className={`flex gap-4 animate-message-in ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'assistant' && (
                      <div className="w-8 h-8 rounded-full bg-[#166616] flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-4 h-4 text-white" />
                      </div>
                    )}
                    <div className={`space-y-2 ${msg.role === 'user' ? 'max-w-[85%] sm:max-w-[75%]' : 'max-w-[90%] sm:max-w-[78%]'}`}>
                      <div className={`text-sm ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'} ${msg.role === 'user' ? 'text-right' : ''}`}>
                        {msg.role === 'user' ? 'You' : 'Ask ADZA'}
                      </div>
                      <div
                        className={`break-words leading-relaxed rounded-2xl px-4 py-3 ${
                          msg.role === 'user'
                            ? theme === 'dark'
                              ? 'bg-[#275d27] text-white whitespace-pre-wrap'
                              : 'bg-[#e8f5e9] text-neutral-900 whitespace-pre-wrap'
                            : theme === 'dark'
                              ? 'bg-[#1e1f20] text-white border border-neutral-800'
                              : 'bg-[#FBFFFB] text-neutral-900 border border-neutral-200'
                        }`}
                      >
                        {msg.role === 'assistant' ? (
                          <AssistantMessageMarkdown content={msg.content} citations={getMessageCitations(msg)} />
                        ) : (
                          renderMessageContent(msg.content, getMessageCitations(msg))
                        )}
                        
                        {msg.role === 'assistant' && (
                          <>
                            <AcfBadge acf={msg.metadata?.acf} />
                            <MessageCitations citations={getMessageCitations(msg)} theme={theme} />
                          </>
                        )}
                      </div>
                      
                      {msg.role === 'user' && (
                        <div className="flex justify-end mt-1.5">
                          <CopyButton
                            content={msg.content}
                            theme={theme}
                            prominent={true}
                            tooltip="Copy question to re-ask in another perspective"
                          />
                        </div>
                      )}
                      
                      {msg.role === 'assistant' && <MessageArtifacts messageId={msg.id} artifacts={msg.metadata?.artifacts ?? []} />}
                      {msg.role === 'assistant' && (
                        <div className="flex items-center gap-1 mt-2">
                          <CopyButton content={msg.content} theme={theme} />
                          <MessageFeedback messageId={msg.id} initialFeedback={msg.metadata?.feedback} />
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-[#166616] flex items-center justify-center flex-shrink-0">
                      <img
                        src="/OpenTrace-Favicon.png"
                        alt="Ask ADZA"
                        className="w-5 h-5"
                      />
                    </div>
                    <div className="flex-1">
                      <div className={`text-sm mb-2 ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'}`}>
                        Ask ADZA
                      </div>
                      <PhasedLoadingIndicator theme={theme} />
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </main>

        {/* Input Area */}
        {currentChat && currentChat.messages && currentChat.messages.length > 0 && (
          <div className={`sticky bottom-0 ${theme === 'dark' ? 'bg-[#131314]' : 'bg-white'} border-t ${theme === 'dark' ? 'border-neutral-800' : 'border-neutral-200'}`}>
            <div className="max-w-3xl mx-auto px-4 py-4">
              <ChatComposer
                message={message}
                setMessage={setMessage}
                onSubmit={handleSendMessage}
                isLoading={isLoading}
                sendingDisabled={sendingDisabled}
                retryCountdown={retryCountdown}
                ongoingCategory={ongoingCategory}
                setOngoingCategory={(val) => setOngoingCategory(val)}
                availablePerspectives={availablePerspectives}
              />
              
              <p className={`text-xs text-center mt-3 ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-500'}`}>
                Ask ADZA can make mistakes. Verify important information.
              </p>
              {usageLimitReached && (
                <p className={`text-xs text-center mt-2 ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'}`}>
                  Upgrade your plan or wait for your monthly reset to continue asking questions.
                </p>
              )}
              {onboardingIncomplete && (
                <p className={`text-xs text-center mt-2 ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'}`}>
                  Complete onboarding to start chatting.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
      {onboardingIncomplete && (
        <div className="absolute inset-0 z-30 pointer-events-none">
          <div className="pointer-events-auto absolute inset-x-0 top-16 bottom-0 bg-black/30 backdrop-blur-[1px]" />
          <div className="pointer-events-auto absolute inset-x-0 top-16 bottom-4 overflow-y-auto p-3 sm:p-4 md:p-6">
            <SubscriptionScreen onActivated={onSubscriptionActivated} user={user} />
          </div>
        </div>
      )}

      <Dialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{isGuest ? 'Sign out of guest access?' : 'Confirm Sign Out'}</DialogTitle>
            <DialogDescription>
              {isGuest
                ? 'Guest accounts have no password, so you can’t sign back in. Signing out permanently loses your chats.'
                : 'Are you sure you want to sign out?'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLogoutConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleLogout}
              className={isGuest ? 'bg-red-600 hover:bg-red-700' : 'bg-[#166616] hover:bg-[#0f4d0f]'}
            >
              {isGuest ? 'Sign out and lose chats' : 'Sign out'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
  <DialogContent
    className={`w-full sm:max-w-3xl h-[600px] max-h-[85vh] flex flex-col rounded-2xl overflow-hidden p-0 ${
      theme === 'dark'
        ? 'bg-[#26272b] border-neutral-700'
        : 'bg-white border-neutral-200'
    }`}
  >
    {/* Header (fixed) */}
    <div
      className={`shrink-0 p-6 border-b ${
        theme === 'dark' ? 'border-neutral-700' : 'border-neutral-200'
      }`}
    >
      <DialogHeader>
        <DialogTitle>Settings</DialogTitle>
        <DialogDescription>
          Manage your Ask ADZA profile and account preferences.
        </DialogDescription>
      </DialogHeader>
    </div>

    {/* Body (scroll container lives inside right panel) */}
    <div className="flex-1 min-h-0 flex flex-col sm:grid sm:grid-cols-[220px_minmax(0,1fr)]">
      {/* Left nav */}
      <div
        className={`shrink-0 border-b sm:border-b-0 sm:border-r p-4 ${
          theme === 'dark' ? 'border-neutral-700' : 'border-neutral-200'
        }`}
      >
        <nav className="flex flex-row overflow-x-auto gap-2 pb-2 sm:pb-0 sm:flex-col sm:gap-1 scrollbar-hide">
          <button
            type="button"
            onClick={() => setSettingsTab('general')}
            className={`flex flex-1 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors sm:flex-none whitespace-nowrap ${
              settingsTab === 'general'
                ? theme === 'dark'
                  ? 'bg-neutral-700 text-white'
                  : 'bg-neutral-100 text-neutral-900'
                : theme === 'dark'
                  ? 'text-neutral-300 hover:bg-neutral-800'
                  : 'text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            <Settings className="h-4 w-4" />
            General
          </button>

          <button
            type="button"
            onClick={() => setSettingsTab('profile')}
            className={`flex flex-1 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors sm:flex-none whitespace-nowrap ${
              settingsTab === 'profile'
                ? theme === 'dark'
                  ? 'bg-neutral-700 text-white'
                  : 'bg-neutral-100 text-neutral-900'
                : theme === 'dark'
                  ? 'text-neutral-300 hover:bg-neutral-800'
                  : 'text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            <UserIcon className="h-4 w-4" />
            Profile
          </button>
          <button type="button" onClick={() => setSettingsTab('subscription')} className={`flex flex-1 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors sm:flex-none whitespace-nowrap ${settingsTab === 'subscription' ? (theme === 'dark' ? 'bg-neutral-700 text-white' : 'bg-neutral-100 text-neutral-900') : (theme === 'dark' ? 'text-neutral-300 hover:bg-neutral-800' : 'text-neutral-700 hover:bg-neutral-100')}`}><BadgeCheck className="h-4 w-4" />Subscription / Plan</button>
          {!isGuest && (
            <button type="button" onClick={() => setSettingsTab('security')} className={`flex flex-1 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors sm:flex-none whitespace-nowrap ${settingsTab === 'security' ? (theme === 'dark' ? 'bg-neutral-700 text-white' : 'bg-neutral-100 text-neutral-900') : (theme === 'dark' ? 'text-neutral-300 hover:bg-neutral-800' : 'text-neutral-700 hover:bg-neutral-100')}`}><Lock className="h-4 w-4" />Security</button>
          )}
        </nav>
      </div>

      {/* Right content (THIS is the scroll area) */}
      <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
        <div className="space-y-5">
          

          

          {settingsTab === 'general' && (
            <section className="space-y-3">
              <h3 className="text-lg font-medium">Theme</h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { value: 'light' as const, label: 'Light', icon: Sun },
                  { value: 'dark' as const, label: 'Dark', icon: Moon },
                  { value: 'system' as const, label: 'System', icon: Monitor },
                ].map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => handleThemePreferenceChange(value)}
                    className={`rounded-2xl border px-4 py-6 text-center transition-all ${
                      themePreference === value
                        ? theme === 'dark'
                          ? 'border-green-500 ring-2 ring-green-500 bg-green-950/20 text-green-400'
                          : 'border-[#166616] ring-2 ring-[#166616] bg-green-50/50 text-[#166616]'
                        : theme === 'dark'
                          ? 'border-neutral-700 hover:border-neutral-600 text-neutral-100'
                          : 'border-neutral-200 hover:border-neutral-300 text-neutral-900'
                    }`}
                  >
                    <Icon className="mx-auto mb-2 h-5 w-5" />
                    <span className="font-medium">{label}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {settingsTab === 'profile' && (
            <div className="space-y-6">
              <section
                className={`space-y-4 rounded-2xl border p-4 ${
                  theme === 'dark' ? 'border-neutral-700' : 'border-neutral-200'
                }`}
              >
                <h3 className="text-lg font-medium">Update profile</h3>

                {isProfileLoading ? (
                  <p className={`text-sm ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                    Loading profile...
                  </p>
                ) : (
                  <form className="space-y-4" onSubmit={handleUpdateProfile}>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">Full Name</label>
                      <input
                        value={updateName}
                        onChange={(e) => setUpdateName(e.target.value)}
                        placeholder="Name"
                        className={`w-full rounded-xl border px-3 py-2 outline-none transition-colors ${
                          theme === 'dark'
                            ? 'border-neutral-700 bg-[#1f2024] text-white placeholder:text-neutral-500 focus:border-neutral-500'
                            : 'border-neutral-200 text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400'
                        }`}
                      />
                    </div>
                    {!isGuest && (
                      <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1 block">Email</label>
                        <input
                          type="email"
                          value={updateEmail}
                          onChange={(e) => setUpdateEmail(e.target.value)}
                          placeholder="Email"
                          className={`w-full rounded-xl border px-3 py-2 outline-none transition-colors ${
                            theme === 'dark'
                              ? 'border-neutral-700 bg-[#1f2024] text-white placeholder:text-neutral-500 focus:border-neutral-500'
                              : 'border-neutral-200 text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400'
                          }`}
                        />
                        {profileData?.emailChangePending && (
                          <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                            Confirmation sent to {profileData.pendingEmail}. Active address remains {profileData.email} until confirmed.
                          </p>
                        )}
                      </div>
                    )}

                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">Organization</label>
                      <input
                        type="text"
                        value={updateOrg}
                        onChange={(e) => setUpdateOrg(e.target.value)}
                        placeholder="Organization (optional)"
                        className={`w-full rounded-xl border px-3 py-2 outline-none transition-colors ${
                          theme === 'dark'
                            ? 'border-neutral-700 bg-[#1f2024] text-white placeholder:text-neutral-500 focus:border-neutral-500'
                            : 'border-neutral-200 text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400'
                        }`}
                      />
                    </div>

                    <div className="relative">
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">Role / Profession</label>
                      <select
                        value={updateRole}
                        onChange={(e) => setUpdateRole(e.target.value)}
                        className={`w-full appearance-none rounded-xl border px-3 py-2 outline-none transition-colors ${
                          theme === 'dark'
                            ? 'border-neutral-700 bg-[#1f2024] text-white focus:border-neutral-500'
                            : 'border-neutral-200 bg-white text-neutral-900 focus:border-neutral-400'
                        }`}
                      >
                        <option value="">Select role / profession</option>
                        {ROLE_OPTIONS.map((roleOpt) => (
                          <option key={roleOpt} value={roleOpt}>{roleOpt}</option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-[34px] h-4 w-4 text-neutral-500" />
                    </div>

                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">Intended Usage</label>
                      <Textarea
                        value={updateUsage}
                        onChange={(e) => setUpdateUsage(e.target.value)}
                        placeholder="Intended usage (optional)"
                        className={`w-full min-h-24 rounded-xl border px-3 py-2 outline-none transition-colors resize-none ${
                          theme === 'dark'
                            ? 'border-neutral-700 bg-[#1f2024] text-white placeholder:text-neutral-500 focus:border-neutral-500'
                            : 'border-neutral-200 text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400'
                        }`}
                      />
                    </div>

                    <div className="flex justify-end pt-1">
                      <Button
                        type="submit"
                        disabled={isSettingsSubmitting}
                        className="bg-[#166616] hover:bg-[#0f4d0f] text-white"
                      >
                        {isSettingsSubmitting ? 'Saving...' : 'Save changes'}
                      </Button>
                    </div>
                  </form>
                )}
              </section>
            </div>
          )}

          {settingsTab === 'security' && !isGuest && (
            <div className="space-y-6">
              <section className={`space-y-4 rounded-2xl border p-4 ${theme === 'dark' ? 'border-neutral-700' : 'border-neutral-200'}`}>
                <h3 className="text-lg font-medium">Change Password</h3>
                <form className="space-y-4" onSubmit={handleUpdatePassword}>
                  <div className="relative">
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Current Password</label>
                    <input
                      type={showCurrentPassword ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      className={`w-full rounded-xl border px-3 py-2 outline-none transition-colors pr-10 ${
                        theme === 'dark'
                          ? 'border-neutral-700 bg-[#1f2024] text-white placeholder:text-neutral-500 focus:border-neutral-500'
                          : 'border-neutral-200 text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400'
                      }`}
                    />
                    <button type="button" className="absolute right-3 top-[28px] text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300" onClick={() => setShowCurrentPassword(!showCurrentPassword)}>
                      {showCurrentPassword ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                    </button>
                  </div>
                  <div className="relative">
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">New Password</label>
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password"
                      className={`w-full rounded-xl border px-3 py-2 outline-none transition-colors pr-10 ${
                        theme === 'dark'
                          ? 'border-neutral-700 bg-[#1f2024] text-white placeholder:text-neutral-500 focus:border-neutral-500'
                          : 'border-neutral-200 text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400'
                      }`}
                    />
                    <button type="button" className="absolute right-3 top-[28px] text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300" onClick={() => setShowNewPassword(!showNewPassword)}>
                      {showNewPassword ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                    </button>
                  </div>
                  <div className="relative">
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Confirm New Password</label>
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className={`w-full rounded-xl border px-3 py-2 outline-none transition-colors pr-10 ${
                        theme === 'dark'
                          ? 'border-neutral-700 bg-[#1f2024] text-white placeholder:text-neutral-500 focus:border-neutral-500'
                          : 'border-neutral-200 text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400'
                      }`}
                    />
                    <button type="button" className="absolute right-3 top-[28px] text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                      {showConfirmPassword ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                    </button>
                  </div>
                  <div className="flex justify-end pt-1">
                    <Button type="submit" disabled={isSettingsSubmitting} className="bg-[#166616] hover:bg-[#0f4d0f] text-white">
                      {isSettingsSubmitting ? 'Saving...' : 'Update password'}
                    </Button>
                  </div>
                </form>
              </section>

              {/* Delete account (Danger Zone) */}
              <section className="space-y-3 border border-red-500/30 bg-red-500/5 dark:bg-red-950/20 rounded-xl p-5 mt-6">
                <h4 className="text-red-600 dark:text-red-400 font-semibold text-base mb-1">Delete Account</h4>
                <p className={`text-sm ${theme === 'dark' ? 'text-neutral-300' : 'text-neutral-600'}`}>
                  Permanently delete your account, active subscription, and chat history. This action cannot be undone.
                </p>
                <div className="flex justify-start pt-2">
                  <Button
                    type="button"
                    onClick={() => {
                      setDeletePassword('');
                      setConfirmDeleteDialogOpen(true);
                    }}
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    Delete account...
                  </Button>
                </div>
              </section>
            </div>
          )}
          {settingsTab === 'subscription' && (
            <section className="space-y-4">
              <h3 className="text-lg font-medium">Subscription / Plan</h3>
              <div className={`rounded-2xl border p-5 ${theme === 'dark' ? 'border-neutral-700 bg-[#1f2024]' : 'border-neutral-200 bg-neutral-50/70'}`}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-neutral-500 mb-1">Current Plan</p>
                    <div className="flex items-center gap-3">
                      <h4 className="text-base font-semibold">{subscriptionPlanType || 'Not available'}</h4>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${subscriptionActiveStatus ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-400'}`}>
                        {subscriptionActiveStatus ? 'Active' : (subscriptionStatus?.status ? subscriptionStatus.status.charAt(0).toUpperCase() + subscriptionStatus.status.slice(1) : 'Inactive')}
                      </span>
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-lg font-semibold">{Number.isFinite(subscriptionPrice) ? formatCurrency(subscriptionPrice) : '---'}<span className="text-sm font-normal text-neutral-500">/{subscriptionBillingFrequency === 'yearly' ? 'yr' : 'mo'}</span></p>
                  </div>
                </div>

                <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2 pt-4 border-t border-neutral-200 dark:border-neutral-700">
                  <div>
                    <p className="text-xs text-neutral-500">Billing Frequency</p>
                    <p className="text-sm font-medium capitalize">{subscriptionBillingFrequency}</p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500">Usage</p>
                    <p className="text-sm font-medium">{usageSummaryText}</p>
                  </div>
                  {subscriptionRenewalDate && (
                    <div>
                      <p className="text-xs text-neutral-500">Renewal / Expiry</p>
                      <p className="text-sm font-medium">{new Date(subscriptionRenewalDate).toLocaleDateString()}</p>
                    </div>
                  )}
                  {subscriptionStatus?.monthResetDate && (
                    <div>
                      <p className="text-xs text-neutral-500">Month Reset</p>
                      <p className="text-sm font-medium">{new Date(subscriptionStatus.monthResetDate).toLocaleDateString()}</p>
                    </div>
                  )}
                </div>
                {subscriptionStatus?.cancelAtPeriodEnd && <p className="text-amber-600 text-sm mt-3 pt-3 border-t border-amber-100 dark:border-amber-900/30">Cancellation scheduled at period end.</p>}
              </div>

              <div className={`space-y-4 rounded-2xl border p-5 ${theme === 'dark' ? 'border-neutral-700 bg-[#1f2024]' : 'border-neutral-200 bg-white'}`}>
                <div>
                  <h4 className="text-sm font-semibold mb-1">Upgrade or change plan</h4>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">{isGuest ? 'Guest accounts switch plans straight away, with no payment.' : 'Free changes update immediately; some paid changes may require Stripe confirmation.'}</p>
                </div>
                
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <select value={selectedUpgradePlan} onChange={(e) => setSelectedUpgradePlan(e.target.value)} className={`w-full appearance-none rounded-xl border px-3 py-2.5 pr-10 text-sm ${theme === 'dark' ? 'bg-[#26272b] border-neutral-700 text-white focus:border-neutral-500' : 'bg-white border-neutral-200 text-neutral-900 focus:border-neutral-400'} outline-none transition-colors`}>
                      <option value="">Select plan to change to</option>
                      {upgradePlanOptions.map((plan) => <option key={plan.value} value={plan.value}>{plan.label}</option>)}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
                  </div>
                  
                  {/* Free only comes monthly and the backend ignores the frequency for it. */}
                  {selectedUpgradePlan !== 'Free' && (
                    <div className="relative">
                      <select value={selectedUpgradeBilling} onChange={(e) => setSelectedUpgradeBilling(e.target.value as BillingFrequency)} className={`w-full appearance-none rounded-xl border px-3 py-2.5 pr-10 text-sm ${theme === 'dark' ? 'bg-[#26272b] border-neutral-700 text-white focus:border-neutral-500' : 'bg-white border-neutral-200 text-neutral-900 focus:border-neutral-400'} outline-none transition-colors`}>
                        {BILLING_FREQUENCIES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
                    </div>
                  )}
                </div>

                {upgradePlanContent && !isGuest && <p className="text-xs font-medium text-[#166616] dark:text-[#9eff9c]">New total: {formatCurrency(upgradePlanContent.pricing[selectedUpgradeBilling])} ({formatQueryLimit(upgradePlanContent.queriesPerMonth)} usage credits).</p>}
                
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  {!pendingUpgradePayment && (
                    <Button type="button" onClick={handleUpgrade} disabled={!selectedUpgradePlan || isSettingsSubmitting} className="flex-1 bg-[#166616] text-white hover:bg-[#115411]">{isSettingsSubmitting ? 'Processing...' : 'Update Plan'}</Button>
                  )}
                  {/* Guests can't cancel; they switch plans instead. */}
                  {!isGuest && (
                    <Button type="button" variant="outline" onClick={handleCancelPlan} disabled={isSettingsSubmitting} className="sm:flex-none border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30">Cancel subscription</Button>
                  )}
                </div>

                {pendingUpgradePayment && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-200 mt-4">
                    <p className="font-semibold mb-2">Payment confirmation required</p>
                    <p className="mb-4 text-amber-800 dark:text-amber-300">Stripe requires confirmation before this plan or billing-frequency change is active.</p>
                    {stripePromise && <Elements stripe={stripePromise} options={{ clientSecret: pendingUpgradePayment.clientSecret }}>
                      <UpgradePaymentForm
                        intent={pendingUpgradePayment}
                        onActivated={async () => {
                          const latestSub = await getCurrentSubscription().catch(() => null);
                          const planType = normalizeUpgradePlanType(selectedUpgradePlan);
                          const planName = latestSub?.planName || (planType ? PLAN_CONTENT[planType]?.displayName || `${planType} Plan` : selectedUpgradePlan);
                          const subPrice = latestSub?.price !== undefined && latestSub?.price !== null ? Number(latestSub.price) : NaN;
                          const price = Number.isFinite(subPrice) ? formatCurrency(subPrice) : (upgradePlanContent ? formatCurrency(upgradePlanContent.pricing[selectedUpgradeBilling]) : '');
                          const renewalDate = (latestSub?.currentPeriodEnd || latestSub?.renewalDate)
                            ? new Date(latestSub.currentPeriodEnd || latestSub.renewalDate!).toLocaleDateString()
                            : 'the next billing cycle';
                          const msg = price
                            ? `You're now on ${planName}. Your next bill of ${price} is on ${renewalDate}.`
                            : `You're now on ${planName}. Your next renewal date is ${renewalDate}.`;
                          toast.success(msg);
                          setPendingUpgradePayment(null);
                          setSelectedUpgradePlan('');
                          await loadSubscriptionDetails();
                          setTimeout(() => {
                            window.location.reload();
                          }, 1500);
                        }}
                        setError={(err) => { if (err) toast.error(err); }}
                        setSuccess={(msg) => { if (msg) toast.success(msg); }}
                        setSubmitting={setIsSettingsSubmitting}
                      />
                    </Elements>}
                  </div>
                )}
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-2">Active subscriptions keep access until expiry when cancelled. Past-due subscriptions end immediately if cancelled.</p>
                <p className="text-xs text-center text-neutral-400 dark:text-neutral-500 pt-4 border-t border-neutral-200 dark:border-neutral-700">
                  Ask ADZA is built by OpenTrace Africa
                </p>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  </DialogContent>
</Dialog>

      <Dialog open={confirmDeleteDialogOpen} onOpenChange={setConfirmDeleteDialogOpen}>
        <DialogContent className={`sm:max-w-md rounded-2xl ${theme === 'dark' ? 'bg-[#26272b] border-neutral-700' : 'bg-white border-neutral-200'}`}>
          <DialogHeader>
            <DialogTitle className="text-red-600 dark:text-red-400">Delete your account?</DialogTitle>
            <DialogDescription className="text-sm pt-2 text-neutral-600 dark:text-neutral-300">
              Delete your account? This will permanently delete your account and chat history and cancel your subscription. This cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleDeleteAccount} className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400 block">
                Confirm with password:
              </label>
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter your password"
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none transition-colors ${
                  theme === 'dark'
                    ? 'border-neutral-700 bg-[#1f2024] text-white placeholder:text-neutral-500 focus:border-red-500'
                    : 'border-neutral-200 text-neutral-900 placeholder:text-neutral-400 focus:border-red-400'
                }`}
              />
            </div>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-neutral-200 dark:border-neutral-700"></div>
              <span className="flex-shrink mx-3 text-xs text-neutral-400">or for Google accounts</span>
              <div className="flex-grow border-t border-neutral-200 dark:border-neutral-700"></div>
            </div>

            <div>
              <GoogleSignInButton
                onCredential={handleDeleteAccountWithGoogle}
                disabled={isSettingsSubmitting || isGoogleDeleteLoading}
                text="continue_with"
              />
              {isGoogleDeleteLoading && (
                <p className="text-center text-xs text-neutral-500 mt-1">Verifying Google account...</p>
              )}
            </div>

            <DialogFooter className="flex sm:justify-between gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmDeleteDialogOpen(false)}
                disabled={isSettingsSubmitting || isGoogleDeleteLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!deletePassword.trim() || isSettingsSubmitting || isGoogleDeleteLoading}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {isSettingsSubmitting ? 'Deleting...' : 'Delete account'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={archivedChatsOpen} onOpenChange={setArchivedChatsOpen}>
        <DialogContent className={`sm:max-w-xl rounded-2xl ${theme === 'dark' ? 'bg-[#26272b] border-neutral-700' : 'bg-white border-neutral-200'}`}>
          <DialogHeader>
            <DialogTitle>Archived chats</DialogTitle>
            <DialogDescription>Review archived conversations, reopen them, or unarchive.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
            {archivedChatsLoading && <p className="text-sm text-neutral-500">Loading archived chats...</p>}
            {!archivedChatsLoading && archivedChatRows.length === 0 && <p className="text-sm text-neutral-500">No archived chats yet.</p>}
            {archivedChatRows.map((chat) => (
              <div key={chat.id} className={`rounded-2xl border p-3 flex items-center justify-between gap-3 ${theme === 'dark' ? 'border-neutral-700 bg-[#1f2024]' : 'border-neutral-200 bg-neutral-50/70'}`}>
                <div className="min-w-0">
                  <p className="truncate font-medium">{chat.title}</p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">{new Date(chat.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => { handleChatSelect(chat.id); setArchivedChatsOpen(false); }}>Open</Button>
                  <Button size="sm" onClick={async () => { await handleUnarchive(chat.id); setArchivedChatRows((prev) => prev.filter((item) => item.id !== chat.id)); await loadChatList(); }} className="bg-[#166616] text-white hover:bg-[#115411]">Unarchive</Button>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={reportBugOpen} onOpenChange={setReportBugOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Report a bug</DialogTitle>
            <DialogDescription>
              Share the issue details and we&apos;ll investigate.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              console.log('Bug report submitted:', {
                title: reportBugTitle,
                description: reportBugDescription,
              });
              setReportBugOpen(false);
              setReportBugTitle('');
              setReportBugDescription('');
            }}
          >
            <div className="space-y-2">
              <label className="text-sm font-medium">Title</label>
              <input
                type="text"
                value={reportBugTitle}
                onChange={(e) => setReportBugTitle(e.target.value)}
                className={`w-full rounded-md border px-3 py-2 text-sm outline-none focus:border-[#166616] ${
                  theme === 'dark'
                    ? 'bg-[#1e1f20] border-neutral-700 text-white placeholder:text-neutral-500'
                    : 'bg-white border-neutral-300 text-neutral-900 placeholder:text-neutral-500'
                }`}
                placeholder="Short summary of the issue"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <Textarea
                value={reportBugDescription}
                onChange={(e) => setReportBugDescription(e.target.value)}
                className={`min-h-28 ${
                  theme === 'dark'
                    ? 'bg-[#1e1f20] border-neutral-700 text-white placeholder:text-neutral-500'
                    : 'bg-white border-neutral-300 text-neutral-900 placeholder:text-neutral-500'
                }`}
                placeholder="What happened, and how can we reproduce it?"
                required
              />
            </div>
            <DialogFooter>
              <Button type="submit" className="bg-[#166616] hover:bg-[#0f4d0f]">
                Submit
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}



























