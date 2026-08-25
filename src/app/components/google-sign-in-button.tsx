import { useEffect, useRef, useState } from 'react';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '1092475142109-f64uqjciniuh5hfj92ftii41ptttifne.apps.googleusercontent.com';
const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

type GoogleCredentialResponse = {
  credential?: string;
};

type GoogleButtonProps = {
  onCredential: (credential: string) => void | Promise<void>;
  disabled?: boolean;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: { client_id: string; callback: (response: GoogleCredentialResponse) => void }) => void;
          renderButton: (element: HTMLElement, options: Record<string, string | number | boolean>) => void;
        };
      };
    };
  }
}

let googleScriptPromise: Promise<void> | null = null;

const loadGoogleScript = (): Promise<void> => {
  if (window.google?.accounts?.id) return Promise.resolve();

  if (!googleScriptPromise) {
    googleScriptPromise = new Promise((resolve, reject) => {
      const existingScript = document.querySelector<HTMLScriptElement>(`script[src="${GOOGLE_SCRIPT_SRC}"]`);
      if (existingScript) {
        existingScript.addEventListener('load', () => resolve(), { once: true });
        existingScript.addEventListener('error', () => reject(new Error('Google sign-in could not be loaded.')), { once: true });
        return;
      }

      const script = document.createElement('script');
      script.src = GOOGLE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Google sign-in could not be loaded.'));
      document.head.appendChild(script);
    });
  }

  return googleScriptPromise;
};

export function GoogleSignInButton({ onCredential, disabled = false, text = 'continue_with' }: GoogleButtonProps) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);
  const [scriptError, setScriptError] = useState('');

  useEffect(() => {
    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        if (cancelled || !buttonRef.current || !window.google?.accounts?.id) return;

        buttonRef.current.innerHTML = '';
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (response) => {
            if (busyRef.current || disabled) return;
            if (!response.credential) {
              setScriptError('Google sign-in could not be completed. Please try again.');
              return;
            }

            busyRef.current = true;
            setScriptError('');
            try {
              await onCredential(response.credential);
            } finally {
              busyRef.current = false;
            }
          },
        });

        window.google.accounts.id.renderButton(buttonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text,
          shape: 'pill',
          width: Math.min(384, window.innerWidth - 48), // Responsive width for mobile
        });
      })
      .catch(() => {
        if (!cancelled) setScriptError('Google sign-in is unavailable right now. Please try again later.');
      });

    return () => {
      cancelled = true;
    };
  }, [disabled, onCredential, text]);

  return (
    <div className="space-y-2 w-full max-w-full overflow-hidden">
      <div className={`flex justify-center w-full overflow-hidden ${disabled ? 'pointer-events-none opacity-60' : ''}`} ref={buttonRef} />
      {scriptError && <p className="text-center text-xs text-red-600">{scriptError}</p>}
    </div>
  );
}
