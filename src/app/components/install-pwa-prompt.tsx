import { useEffect, useMemo, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from './ui/button';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

const isIosSafari = (): boolean => {
  const ua = window.navigator.userAgent;
  const isIOS = /iphone|ipad|ipod/i.test(ua);
  const isWebkit = /webkit/i.test(ua);
  const isCriOS = /crios|fxios|opios|edgios/i.test(ua);
  return isIOS && isWebkit && !isCriOS;
};

export function InstallPwaPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const showIosHint = useMemo(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches;
    return isIosSafari() && !standalone;
  }, []);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches;
    const fromNavigator = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone || fromNavigator) {
      setIsInstalled(true);
    }

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (isInstalled || dismissed) {
    return null;
  }

  const installFromPrompt = async () => {
    if (!deferredPrompt) {
      return;
    }

    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  if (!deferredPrompt && !showIosHint) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-[100] w-[calc(100%-2rem)] max-w-sm rounded-xl border border-neutral-200 bg-white/95 shadow-lg backdrop-blur-sm p-4">
      <button
        type="button"
        aria-label="Dismiss install prompt"
        onClick={() => setDismissed(true)}
        className="absolute right-2 top-2 rounded p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-700"
      >
        <X className="h-4 w-4" />
      </button>

      <p className="text-sm font-medium text-neutral-900">Install Ask ADZA</p>
      <p className="mt-1 text-xs text-neutral-600">
        {deferredPrompt
          ? 'Add Ask ADZA to your device for a faster, app-like experience.'
          : 'On iPhone/iPad, tap Share and choose “Add to Home Screen”.'}
      </p>

      {deferredPrompt && (
        <Button
          onClick={installFromPrompt}
          className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 bg-[#166616] hover:bg-[#145914]"
        >
          <Download className="h-4 w-4" />
          Install App
        </Button>
      )}
    </div>
  );
}
