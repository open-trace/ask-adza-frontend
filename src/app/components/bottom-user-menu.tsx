import { useState } from 'react';
import { ChevronUp, LogOut, Settings, UserCircle2 } from 'lucide-react';
import { clearAuthToken, logout } from '../../services/auth';
import type { User } from '../../services/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

export function BottomUserMenu({ user }: { user: User }) {
  const [loggingOut, setLoggingOut] = useState(false);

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

  return (
    <div className="fixed bottom-4 left-4 z-50">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-800 shadow-lg transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:bg-[#232425] dark:text-neutral-100 dark:hover:bg-[#2d2e2f]"
            aria-label="Open user menu"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#166616]/90 text-xs font-semibold text-white">
              {userInitial}
            </div>
            <span className="max-w-[130px] truncate">{user.name || user.email}</span>
            <ChevronUp className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-56">
          <DropdownMenuItem onClick={() => { window.location.href = '/'; }}>
            <UserCircle2 className="mr-2 h-4 w-4" />
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => { window.location.href = '/'; }}>
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </DropdownMenuItem>
          <DropdownMenuItem className="text-red-600 focus:text-red-600" onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            {loggingOut ? 'Logging out...' : 'Logout'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
