import { useEffect, useMemo, useState } from 'react';
import { verifyEmailChange, clearAuthToken } from '../../services/auth';
import { handleApiError } from '../../services/api';
import { Button } from './ui/button';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

type VerificationState = 'loading' | 'success' | 'error';

export function VerifyEmailChangeScreen() {
  const token = useMemo(() => new URLSearchParams(window.location.search).get('token') || '', []);
  const [state, setState] = useState<VerificationState>('loading');
  const [message, setMessage] = useState('Verifying your email change...');

  useEffect(() => {
    (async () => {
      if (!token) {
        setState('error');
        setMessage('Confirmation token is required. Please use the link sent to your new email address.');
        return;
      }

      try {
        const response = await verifyEmailChange(token);
        // Clear authentication session as old address no longer signs in
        clearAuthToken();
        setState('success');
        setMessage(response.message || 'Your email address has been updated. Please sign in with your new address.');
      } catch (error) {
        setState('error');
        setMessage(handleApiError(error));
      }
    })();
  }, [token]);

  const handleGoToLogin = () => {
    clearAuthToken();
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#131314] flex items-center justify-center p-6 relative">
      <div className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-neutral-800 p-8 space-y-6 bg-white dark:bg-[#1e1f20] shadow-sm text-center">
        <div className="flex justify-center">
          {state === 'loading' && (
            <div className="w-12 h-12 rounded-full bg-[#166616]/10 flex items-center justify-center text-[#166616]">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          )}
          {state === 'success' && (
            <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
              <CheckCircle2 className="w-7 h-7" />
            </div>
          )}
          {state === 'error' && (
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400">
              <AlertCircle className="w-7 h-7" />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
            Email Address Update
          </h1>
          <p className={`text-sm ${
            state === 'success' 
              ? 'text-neutral-700 dark:text-neutral-300' 
              : state === 'error' 
                ? 'text-red-600 dark:text-red-400' 
                : 'text-neutral-600 dark:text-neutral-400'
          }`}>
            {message}
          </p>
        </div>

        <div className="pt-2">
          <Button 
            className="w-full h-11 bg-[#166616] hover:bg-[#0f4d0f] text-white rounded-xl font-medium transition-colors cursor-pointer" 
            onClick={handleGoToLogin}
          >
            Go to Sign In
          </Button>
        </div>
      </div>
    </div>
  );
}
