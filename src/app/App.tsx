import { useState, useEffect } from 'react';
import { LoginScreen } from './components/login-screen';
import { ChatScreenGemini } from './components/chat-screen-gemini';
import { PricingPage } from './components/pricing-page';
import { CheckoutPage } from './components/checkout-page';
import { ThemeProvider } from './components/theme-provider';
import { ToastProvider } from './components/toast-provider';
import { InstallPwaPrompt } from './components/install-pwa-prompt';
import { EmailVerificationScreen } from './components/email-verification-screen';
import { SharedChatPage } from './components/shared-chat-page';
import { EnterprisePage } from './components/enterprise-page';
import { ResetPasswordScreen } from './components/reset-password-screen';
import { CompleteProfileScreen } from './components/complete-profile-screen';
import { VerifyEmailChangeScreen } from './components/verify-email-change-screen';
import { TryScreen } from './components/try-screen';
import { isAuthenticated, clearAuthToken, getCurrentUser } from '../services/auth';
import { getCurrentSubscription, isSubscriptionActive } from '../services/subscription';
import { isPlanType } from './components/pricing-data';
import type { User } from '../services/types';

// Sends a user who hasn't finished onboarding to the right screen and returns whether
// they already have a plan.
const goToPlanSelection = async (): Promise<boolean> => {
  try {
    const sub = await getCurrentSubscription();
    if ((sub?.status === 'active' || sub?.status === 'past_due') && isPlanType(sub.planType)) {
      const frequency = sub.billingFrequency === 'quarterly' || sub.billingFrequency === 'yearly' ? sub.billingFrequency : 'monthly';
      window.history.replaceState(null, '', `/checkout?planType=${encodeURIComponent(sub.planType)}&billingFrequency=${frequency}`);
      return true; 
    }
  } catch {
    // No subscription yet, or it couldn't be loaded: let them choose a plan.
  }

  const { pathname, search } = window.location;
  if (pathname === '/pricing' || pathname === '/checkout') return false;
  const params = new URLSearchParams(search);
  const hasChosenPlan = params.has('planType') || params.has('plan');
  window.history.replaceState(null, '', hasChosenPlan ? `/checkout${search}` : '/pricing');
  return false;
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [subscriptionActive, setSubscriptionActive] = useState(false);
  const [countryRequired, setCountryRequired] = useState(false);
  const [onboardingRequired, setOnboardingRequired] = useState(false);
  const [onboardingPlanLocked, setOnboardingPlanLocked] = useState(false);
  const [guestAccessEnded, setGuestAccessEnded] = useState(false);

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      if (isAuthenticated()) {
        try {
          const userData = await getCurrentUser();
          // Already signed in(normal user or returning guest): keep that session and
          // drop the test link, including its key, from the address bar.
          if (window.location.pathname === '/try') window.history.replaceState(null, '', '/');
          setUser(userData);
          setIsLoggedIn(true);
          
          if (!userData.country) {
            setCountryRequired(true);
          } else {
            setCountryRequired(false);
            if (userData.termsAcceptedAt === null) {
              setOnboardingPlanLocked(await goToPlanSelection());
              setOnboardingRequired(true);
            } else {
              setOnboardingRequired(false);
              const subscription = await isSubscriptionActive();
              setSubscriptionActive(subscription.isActive);
            }
          }
        } catch (error) {
          // Token is invalid or expired
          clearAuthToken();
          setIsLoggedIn(false);
          setUser(null);
        }
      }
      setIsLoading(false);
    };

    checkAuth();

    // Listen for logout events from API interceptor
    const handleLogout = () => {
      setIsLoggedIn(false);
      setUser(null);
      setCountryRequired(false);
    };

    const handleCountryRequired = () => {
      setCountryRequired(true);
      window.history.replaceState(null, '', '/complete-profile');
    };

    const handleOnboardingRequired = () => {
      // Change the address before switching screens, so the checkout page never mounts on
      // the old address and redirects itself to pricing.
      void goToPlanSelection().then((planLocked) => {
        setOnboardingPlanLocked(planLocked);
        setOnboardingRequired(true);
      });
    };

    // the test link was switched off while a guest session was in use.
    const handleGuestAccessDisabled = () => {
      setGuestAccessEnded(true);
      setIsLoggedIn(false);
      setUser(null);
    };

    window.addEventListener('auth:logout', handleLogout);
    window.addEventListener('auth:country-required', handleCountryRequired);
    window.addEventListener('auth:onboarding-required', handleOnboardingRequired);
    window.addEventListener('auth:guest-access-disabled', handleGuestAccessDisabled);    
    
    const handlePopState = () => {
      // Force a re-render when location changes
      setUser(prev => prev ? { ...prev } : null);
    };
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('auth:logout', handleLogout);
      window.removeEventListener('auth:country-required', handleCountryRequired);
      window.removeEventListener('auth:onboarding-required', handleOnboardingRequired);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('auth:guest-access-disabled', handleGuestAccessDisabled);
    };
  }, []);

  const handleLogin = async (userData: User, profileComplete = Boolean(userData.country)) => {
    if (!profileComplete || !userData.country) {
      setUser(userData);
      setIsLoggedIn(true);
      setCountryRequired(true);
      window.history.replaceState(null, '', '/complete-profile');
      return;
    }

    if (userData.termsAcceptedAt === null) {
      // Decide where to go while the login screen is still showing, so pricing doesn't
      // flash before a user with a plan is moved to their onboarding form.
      const planLocked = await goToPlanSelection();
      setUser(userData);
      setIsLoggedIn(true);
      setCountryRequired(false);
      setOnboardingPlanLocked(planLocked);
      setOnboardingRequired(true);
      return;
    }

    setUser(userData);
    setIsLoggedIn(true);
    setCountryRequired(false);
    setOnboardingRequired(false);
    const subscription = await isSubscriptionActive();
    setSubscriptionActive(subscription.isActive);
  };

  const handleProfileComplete = async (userData: User) => {
    // carrying over isGuest from the current session
    const isGuest = userData.isGuest ?? user?.isGuest?? false;
    const nextUser = {...userData, isGuest };
    
    if (userData.termsAcceptedAt === null) {
      // Decided while the country screen is still showing, so pricing doesn't flash.
      const planLocked = await goToPlanSelection();
      setUser(nextUser);
      setCountryRequired(false);
      setOnboardingPlanLocked(planLocked);
      setOnboardingRequired(true);
      return;
    }
    // check the plan while the country screen is still showing to avoid displaying the pricing page for a moment
    let isActive = false;
    try {
      isActive = (await isSubscriptionActive()).isActive;
    } catch {
      // The country is already saved so it carries on; the pricing page is the fallback;
    }

    window.history.replaceState(null, '', isGuest ? '/' : '/pricing');
    setUser(nextUser);
    setSubscriptionActive(isActive);
    setOnboardingRequired(false);
    setCountryRequired(false);
  };

  const handleLogout = () => {
    clearAuthToken();
    setIsLoggedIn(false);
    setUser(null);
    setSubscriptionActive(false);
    setCountryRequired(false);
  };

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <ThemeProvider>
      <ToastProvider>
        <div className="min-h-screen flex items-center justify-center bg-white">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 flex items-center justify-center mx-auto animate-pulse">
              <img
  src="/OpenTrace-Favicon.png"
  alt="Ask ADZA"
  className="w-10 h-10"
/>
            </div>
            <p className="text-neutral-600">Loading Ask ADZA...</p>
          </div>
        </div>
      </ToastProvider>
    </ThemeProvider>
    );
  }

  const pathname = window.location.pathname;
  const searchParams = new URLSearchParams(window.location.search);
  const isEmailVerifyRoute = pathname === '/verify-email';
  const isVerifyEmailChangeRoute = pathname === '/verify-email-change';
  const isResetPasswordRoute = pathname === '/reset-password';
  const isPricingRoute = pathname === '/pricing';
  const isCheckoutRoute = pathname === '/checkout';
  const isTryRoute = pathname === '/try';
  const isCompleteProfileRoute = pathname === '/complete-profile';
  const isEnterpriseRoute = pathname === '/enterprise' || pathname === '/ask-adza-enterprise';
  const shareMatch = pathname.match(/^\/share\/([^/]+)$/);
  const shareToken = shareMatch?.[1];

  return (
    <ThemeProvider>
      <ToastProvider>
      <InstallPwaPrompt />
      {shareToken ? (
        <SharedChatPage shareToken={shareToken} />
      ) : isEnterpriseRoute ? (
        <EnterprisePage />
      ) : isVerifyEmailChangeRoute ? (
        <VerifyEmailChangeScreen />
      ) : isEmailVerifyRoute ? (
        <EmailVerificationScreen />
      ) : isResetPasswordRoute ? (
        <ResetPasswordScreen />
      ) :  !isLoggedIn && (isTryRoute || guestAccessEnded)? (
        <TryScreen onLogin={handleLogin} accessEnded={guestAccessEnded}/>
      ) : !isLoggedIn ? (
        <LoginScreen onLogin={handleLogin} />
      ) : countryRequired || isCompleteProfileRoute || !user?.country ? (
        <CompleteProfileScreen onComplete={handleProfileComplete} />
      ) : onboardingRequired ? (
        isPricingRoute ? (
          <PricingPage user={user!} />
        ) : (
          <CheckoutPage user={user!} planLocked={onboardingPlanLocked} onActivated={() => { setOnboardingRequired(false); setSubscriptionActive(true); window.location.href = '/'; }} />
        )
      ) : !subscriptionActive && !isPricingRoute && !isCheckoutRoute ? (
        <PricingPage user={user!} />
      ) : isPricingRoute ? (
        <PricingPage user={user!} />
      ) : isCheckoutRoute ? (
        <CheckoutPage user={user!} onActivated={() => { setOnboardingRequired(false); setSubscriptionActive(true); window.location.href = '/'; }} />
      ) : (
        <ChatScreenGemini
          onLogout={handleLogout}
          onSubscriptionRequired={() => setSubscriptionActive(false)}
          onSubscriptionActivated={() => setSubscriptionActive(true)}
          onboardingIncomplete={false}
          user={user!}
        />
      )}
    </ToastProvider>
    </ThemeProvider>
  );
}



