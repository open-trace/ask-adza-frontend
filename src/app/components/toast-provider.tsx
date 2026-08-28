import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  toast: {
    success: (msg: string) => void;
    error: (msg: string) => void;
    warning: (msg: string) => void;
    info: (msg: string) => void;
  };
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

const TOAST_DURATION = 8000;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((type: ToastType, message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, TOAST_DURATION);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = {
    success: (msg: string) => addToast('success', msg),
    error: (msg: string) => addToast('error', msg),
    warning: (msg: string) => addToast('warning', msg),
    info: (msg: string) => addToast('info', msg),
  };

  useEffect(() => {
    const handleGlobalToast = (e: CustomEvent) => {
      const { type, message } = e.detail;
      if (type && message) {
        addToast(type, message);
      }
    };
    window.addEventListener('app:toast', handleGlobalToast as EventListener);
    return () => window.removeEventListener('app:toast', handleGlobalToast as EventListener);
  }, [addToast]);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[999999] flex flex-col items-center space-y-2 w-[92vw] max-w-sm sm:max-w-md pointer-events-none">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDismiss={() => removeToast(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const typeConfig = {
    success: {
      icon: CheckCircle2,
      style: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-500/30'
    },
    error: {
      icon: AlertCircle,
      style: 'text-red-700 bg-red-50 dark:bg-red-950/80 dark:text-red-300 border-red-500/30'
    },
    warning: {
      icon: AlertTriangle,
      style: 'text-amber-700 bg-amber-50 dark:bg-amber-950/80 dark:text-amber-300 border-amber-500/30'
    },
    info: {
      icon: Info,
      style: 'text-sky-700 bg-sky-50 dark:bg-sky-950/80 dark:text-sky-300 border-sky-500/30'
    }
  };

  const { icon: Icon, style } = typeConfig[toast.type];

  return (
    <div className={`pointer-events-auto flex w-full items-start gap-3 rounded-xl border p-4 shadow-lg backdrop-blur-md animate-in slide-in-from-top-2 fade-in duration-300 ${style}`}>
      <Icon className="h-5 w-5 shrink-0 mt-0.5" />
      <p className="flex-1 text-sm font-medium">{toast.message}</p>
      <button onClick={onDismiss} className="shrink-0 rounded hover:opacity-70 transition-opacity">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}


