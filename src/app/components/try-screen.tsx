import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { startGuestSession } from '../../services/auth';
import { ApiRequestError, handleApiError } from "../../services/api";
import type { User } from "../../services/types";
import { Button } from "./ui/button";

type TryState = 'ready' | 'starting' | 'error' | 'ended';

interface TryScreenProps {
    onLogin: (user: User, profileComplete?: boolean) => void | Promise<void>;
    // True when a guest's session was rejected becaused the test link has been switched off
    accessEnded?: boolean;
}

const TERMS_URL = 'https://opentrace.africa/policies/ask-adza-terms-of-use/';
const PRIVACY_URL = 'https://opentrace.africa/policies/ask-adza-privacy-policy/';

export function TryScreen({ onLogin, accessEnded = false}: TryScreenProps) {
    // Read the key once, before it is removed from the address bar below.
    const key = useMemo(() => new URLSearchParams(window.location.search).get('key') 
|| '', []);
    const [state, setState] = useState<TryState>(accessEnded ? 'ended' : 'ready');
    const [error, setError] = useState('');

    useEffect(() => {
        if (window.location.pathname === '/try' && window.location.search) {
            window.history.replaceState(null, '', '/try');
        }
    }, []);

    const handleContinue = async () => {
        if (state === 'starting') return;

        if (!key) {
            setState('error');
            setError('This test link is incomplete. Please open the full link you were sent.');
            return;
        }

        setState('starting');
        setError('');

        try {
            const response = await startGuestSession(key);
            // guests have no country selected yet, so the app sends them to country selection next.
            await onLogin(response.user);
        } catch (err) {
            const code = err instanceof ApiRequestError ? err.code : undefined;

            if (code === 'GUEST_ACCESS_DISABLED') {
                setState('ended');
                return;
            }

            setState('error');
            if (code === 'INVALID_GUEST_KEY') {
                setError('This test link is not valid. Please check that you opened the full link you were sent.');
            } else if (code === 'GUEST_RATE_LIMITED') {
                setError('Too many guest sessions have been started from this network. Please try again in an hour.');
            } else {
                setError(handleApiError(err));
            }
        }
    };

    return (
        <div className='min-h-screen bg-white dark:bg-[#131314] flex items-center justify-center p-6'>
            <div className='w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-neutral-800 p-8 space-y-6 bg-white dark:bg-[#1e1f20] shadow-sm text-center'>
                <img src="/OpenTrace-Favicon.png" alt="ask ADZA" className='w-10 h-10 mx-auto'/>
                {state === 'ended' ? (
                    <>
                      <div className='space-y-2'>
                        <h1 className='text-2xl font-semibold text-neutral-900 dark:text-neutral-100'>Test access has ended</h1>
                        <p className='text-sm text-neutral-600 dark:text-neutral-400'>The test link is no longer active. Create a free account to keep using ask ADZA.</p>
                      </div>
                      <Button
                        className='w-full h-11 bg-[#166616] hover:bg-[#0f4d0f] text-white rounded-xl font-medium cursor-pointer'
                        onClick={() => { window.location.href = '/?mode=signup'; }}
                      >
                        Create an account
                      </Button>
                    </>
                ) : (
                    <>
                      <div className='space-y-2'>
                        <h1 className='text-2xl font-semibold text-neutral-900 dark:text-neutral-100'>Try Ask ADZA</h1>
                        <p className='text-sm text-neutral-600 dark:text-neutral-400'>
                           Explore Ask ADZA as a guest. No signup needed.
                        </p>
                      </div>

                      {state === 'error' && (
                        <div className='flex items-start gap-2 text-left text-sm text-red-600 dark:text-red-400 
                        bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-lg px-4 py-3'>
                            <AlertCircle className='w-4 h-4 mt-0.5 shrink-0' />
                            <span>{error}</span>
                        </div>
                      )}

                      <Button
                        className='w-full h-11 bg-[#166616] hover:bg-[#0f4d0f] text-white rounded-xl font-medium cursor-pointer'
                        onClick={handleContinue}
                        disabled={state === 'starting'}
                      >
                        {state === 'starting' ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />Starting...
                            </>
                        ) : (
                            'Continue as guest'
                        )}
                      </Button>

                      <p className='text-xs text-neutral-500 dark:text-neutral-400'>
                        By continuing, you agree to the {' '}
                        <a href={TERMS_URL} target='_blank' rel='noopener noreferrer' className='underline hover:text-[#166616]'>Terms of Use</a>
                        {' '} and {' '}
                        <a href={PRIVACY_URL} target='_blank' rel='noopener noreferrer' className='underline hover:text-[#166616]'>Privacy Policy</a>.
                      </p>
                      <div className='flex items-center gap-3 text-xs text-neutral-400'>
                        <span className='h-px flex-1 bg-neutral-200 dark:bg-neutral-800'/>
                        or
                        <span className='h-px flex-1 bg-neutral-200 dark:bg-neutral-800'/>
                      </div>
                      <div className='flex gap-3'>
                        <Button
                          variant='outline'
                          className='flex-1 h-11 rounded-xl font-medium cursor-pointer'
                          onClick={() => { window.location.href = '/?mode=signup'; }}
                          disabled={state === 'starting'}
                        >
                            Create an account
                        </Button>
                        <Button
                          variant='outline'
                          className='flex-1 h-11 rounded-xl font-medium cursor-pointer'
                          onClick={() => { window.location.href = '/'; }}
                          disabled={state === 'starting'}
                        >
                            Log in
                        </Button>
                      </div>
                    </>
                )}
            </div>
        </div>
    );
}