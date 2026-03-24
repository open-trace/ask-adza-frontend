import { useState, useEffect } from 'react';
import { LoginScreen } from './components/login-screen';
import { ChatScreenGemini } from './components/chat-screen-gemini';
import { ThemeProvider } from './components/theme-provider';
import { isAuthenticated, clearAuthToken, getCurrentUser } from '../services/auth';
import type { User } from '../services/types';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      if (isAuthenticated()) {
        try {
          const userData = await getCurrentUser();
          setUser(userData);
          setIsLoggedIn(true);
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
    };

    window.addEventListener('auth:logout', handleLogout);
    return () => window.removeEventListener('auth:logout', handleLogout);
  }, []);

  const handleLogin = (userData: User) => {
    setUser(userData);
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    clearAuthToken();
    setIsLoggedIn(false);
    setUser(null);
  };

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <ThemeProvider>
        <div className="min-h-screen flex items-center justify-center bg-white">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 bg-gradient-to-br from-[#166616] to-[#166616] rounded-xl flex items-center justify-center shadow-md mx-auto animate-pulse">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                <path d="M2 17l10 5 10-5"/>
                <path d="M2 12l10 5 10-5"/>
              </svg>
            </div>
            <p className="text-neutral-600">Loading Ask ADZA...</p>
          </div>
        </div>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      {!isLoggedIn ? (
        <LoginScreen onLogin={handleLogin} />
      ) : (
        <ChatScreenGemini onLogout={handleLogout} user={user!} />
      )}
    </ThemeProvider>
  );
}