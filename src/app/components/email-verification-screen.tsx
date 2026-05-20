import { useEffect, useMemo, useState } from 'react';
import { verifyEmail } from '../../services/auth';
import { handleApiError } from '../../services/api';
import { Button } from './ui/button';
import { AuthOptionsButton } from './auth-options-button';

type VerificationState = 'loading' | 'success' | 'error';

export function EmailVerificationScreen() {
  const token = useMemo(() => new URLSearchParams(window.location.search).get('token') || '', []);
  const [state, setState] = useState<VerificationState>('loading');
  const [message, setMessage] = useState('Verifying your email...');

  useEffect(() => {
    (async () => {
      if (!token) {
        setState('error');
        setMessage('Verification token is missing. Please use the link from your email.');
        return;
      }

      try {
        const response = await verifyEmail(token);
        setState('success');
        setMessage(response.message || 'Email verified successfully. You can now sign in.');
      } catch (error) {
        setState('error');
        setMessage(handleApiError(error));
      }
    })();
  }, [token]);

  return (
    <div className="min-h-screen bg-white dark:bg-[#131314] flex items-center justify-center p-6 relative">
      <AuthOptionsButton />
      <div className="w-full max-w-lg rounded-2xl border border-neutral-200 p-6 space-y-4 bg-white">
        <h1 className="text-2xl text-neutral-900">Email Verification</h1>
        <p className={`text-sm ${state === 'success' ? 'text-[#166616]' : state === 'error' ? 'text-red-600' : 'text-neutral-600'}`}>{message}</p>
        <Button className="bg-[#166616] text-white" onClick={() => (window.location.href = '/')}>
          Back to Sign In
        </Button>
      </div>
    </div>
  );
}
