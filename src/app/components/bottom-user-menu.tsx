import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, ReceiptText, Settings, UserCircle2 } from 'lucide-react';
import { clearAuthToken, logout } from '../../services/auth';
import type { User } from '../../services/types';

export function BottomUserMenu({ user }: { user: User }) {
  const [loggingOut, setLoggingOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } catch {
      clearAuthToken();
    } finally {
      window.dispatchEvent(new Event('auth:logout'));
      window.location.href = '/';
    }
  };

  const userInitial = (user.name || user.email || 'U').slice(0, 1).toUpperCase();
  const openSettingsTab = (tab: 'profile' | 'general' | 'billing') => {
    sessionStorage.setItem('ask-adza-settings-tab', tab);
    window.location.href = '/';
  };

  return (
    <div className="fixed bottom-4 left-4 z-50" ref={menuRef}>
      {menuOpen && (
        <div className="absolute bottom-full left-0 z-50 mb-2 w-[220px] rounded-xl border border-neutral-200 bg-white p-1 shadow-lg dark:border-neutral-700 dark:bg-[#2d2e2f]">
          <button type="button" onClick={() => openSettingsTab('profile')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-[#3a3b3c]"><UserCircle2 className="h-4 w-4" />Profile</button>
          <button type="button" onClick={() => openSettingsTab('general')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-[#3a3b3c]"><Settings className="h-4 w-4" />Settings</button>
          <button type="button" onClick={() => openSettingsTab('billing')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-[#3a3b3c]"><ReceiptText className="h-4 w-4" />Query usage & billing</button>
          <button type="button" onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-500 transition-colors hover:bg-red-500/10"><LogOut className="h-4 w-4" />{loggingOut ? 'Logging out...' : 'Logout'}</button>
        </div>
      )}
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-neutral-700 transition-colors hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-[#2d2e2f]"
        aria-label="Open user menu"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#166616]/80 text-sm text-white">
          {userInitial}
        </div>
        <span className="max-w-[130px] flex-1 truncate text-sm">{user.name || user.email}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
      </button>
    </div>
  );
}
