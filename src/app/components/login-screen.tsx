import { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Mail, Lock, Eye, EyeOff, User } from 'lucide-react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import loginImage from '../../assets/ML-Ask-ADZA-updated2.webp';
import { forgotPassword, login, resendVerification, signUp } from '../../services/auth';
import { handleApiError } from '../../services/api';
import { MAINTENANCE_MESSAGE, MAINTENANCE_MODE } from '../../config/maintenance';
import type { User as UserType } from '../../services/types';

interface LoginScreenProps {
  onLogin: (user: UserType) => void | Promise<void>;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  // TODO(backend): add password reset endpoints and wire this modal:
  // POST /api/auth/forgot-password and POST /api/auth/reset-password
  const [isLogin, setIsLogin] = useState(true);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(MAINTENANCE_MODE);

  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordSent, setForgotPasswordSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (MAINTENANCE_MODE) {
      setError(MAINTENANCE_MESSAGE);
      setMaintenanceModalOpen(true);
      return;
    }

    setIsLoading(true);

    try {
      if (isLogin) {
        const response = await login({ email, password });
        await onLogin(response.user);
      } else {
        if (!firstName.trim() || !lastName.trim()) {
          setError('Please enter your first and last name');
          setIsLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match');
          setIsLoading(false);
          return;
        }
        if (password.length < 8) {
          setError('Password must be at least 8 characters');
          setIsLoading(false);
          return;
        }

        const fullName = `${firstName.trim()} ${lastName.trim()}`;
        const response = await signUp({
          email,
          password,
          name: fullName,
        });
        setIsLogin(true);
        setPassword('');
        setConfirmPassword('');
        setSuccessMessage(response.message || 'Registration successful. Please check your email/spam folder to verify your account.');
      }
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setIsLoading(false);
    }
  };


  const handleResendVerification = async () => {
    try {
      if (!email) {
        setError('Enter your email to resend verification.');
        return;
      }
      const response = await resendVerification({ email });
      setSuccessMessage(response.message);
    } catch (err) {
      setError(handleApiError(err));
    }
  };

  const handleForgotPassword = async () => {
    if (!forgotPasswordEmail.trim()) {
      setError('Please enter your email address.');
      return;
    }

    try {
      const response = await forgotPassword({ email: forgotPasswordEmail.trim() });
      setError('');
      setForgotPasswordSent(true);
      setSuccessMessage(response.message);
    } catch (err) {
      setError(handleApiError(err));
    }
  };

  return (
    <div className="min-h-screen flex relative">
      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-md space-y-8">
          {/* Logo and Title */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-10 h-10 flex items-center justify-center">
                <img
                  src="/OpenTrace-Favicon.png"
                  alt="Ask ADZA"
                  className="w-9 h-9"
                />
              </div>

              <div className="leading-tight">
                <div className="text-xl text-neutral-900">Ask ADZA</div>
                <div className="text-[10px] text-neutral-400">By OpenTrace Africa</div>
              </div>
            </div>

            <h1 className="text-3xl text-neutral-900 tracking-tight">
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-neutral-500">
              {isLogin
                ? 'Sign in to access Africa’s agricultural intelligence'
                : "Join Africa's agricultural intelligence platform"}
            </p>
          </div>

          {/* Tab Switcher */}
          <div className="flex gap-2 p-1 bg-neutral-100 rounded-xl">
            <button
              type="button"
              onClick={() => setIsLogin(true)}
              
              className={`flex-1 py-2.5 rounded-lg text-sm transition-all ${
                isLogin ? 'bg-white text-[#166616] shadow-sm' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setIsLogin(false)}
              
              className={`flex-1 py-2.5 rounded-lg text-sm transition-all ${
                !isLogin ? 'bg-white text-[#166616] shadow-sm' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Sign Up
            </button>
          </div>

                    {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* First Name and Last Name - Only for Sign Up */}
            {!isLogin && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName" className="text-neutral-700 text-sm">
                    First Name
                  </Label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                    <Input
                      id="firstName"
                      type="text"
                      placeholder="First name"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="h-12 pl-12 bg-white text-neutral-900 placeholder:text-neutral-400 border-neutral-200 focus:border-[#166616] focus:ring-[#166616]/20 rounded-xl"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lastName" className="text-neutral-700 text-sm">
                    Last Name
                  </Label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                    <Input
                      id="lastName"
                      type="text"
                      placeholder="Last name"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="h-12 pl-12 bg-white text-neutral-900 placeholder:text-neutral-400 border-neutral-200 focus:border-[#166616] focus:ring-[#166616]/20 rounded-xl"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Email Input */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-neutral-700 text-sm">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 pl-12 bg-white text-neutral-900 placeholder:text-neutral-400 border-neutral-200 focus:border-[#166616] focus:ring-[#166616]/20 rounded-xl"
                  required
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-2">
              <Label htmlFor="password" className="text-neutral-700 text-sm">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 pl-12 pr-12 bg-white text-neutral-900 placeholder:text-neutral-400 border-neutral-200 focus:border-[#166616] focus:ring-[#166616]/20 rounded-xl"
                  required
                />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Confirm Password - Only for Sign Up */}
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-neutral-700 text-sm">
                  Confirm Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-12 pl-12 pr-12 bg-white text-neutral-900 placeholder:text-neutral-400 border-neutral-200 focus:border-[#166616] focus:ring-[#166616]/20 rounded-xl"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
                {error}
              </div>
            )}
            {successMessage && (
              <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-2 space-y-2">
                <p>{successMessage}</p>
                {isLogin && <Button type="button" variant="outline" onClick={handleResendVerification}>Resend verification email</Button>}
              </div>
            )}

            {/* Remember Me and Forgot Password */}
            {isLogin && (
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-300 text-[#166616] focus:ring-[#166616]"
                  />
                  <span className="text-sm text-neutral-600">Remember me</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setForgotPasswordEmail(email);
                    setForgotPasswordSent(false);
                    setForgotPasswordOpen(true);
                  }}
                  className="text-sm text-[#166616] hover:text-[#0f4d0f] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full h-12 bg-[#166616] hover:bg-[#0f4d0f] text-white rounded-xl transition-colors shadow-sm"
              disabled={isLoading || MAINTENANCE_MODE}
            >
              {isLoading ? 'Loading...' : isLogin ? 'Sign In' : 'Create Account'}
            </Button>
          </form>

          {MAINTENANCE_MODE && (
            <p className="text-center text-sm leading-relaxed text-amber-700">
              {MAINTENANCE_MESSAGE}
            </p>
          )}

          {/* Footer */}
          <p className="text-xs text-center text-neutral-500 leading-relaxed pt-4">
            By continuing, you agree to Ask ADZA&apos;s{' '}
            <a
              href="https://opentrace.africa/policies/ask-adza-terms-of-use/"
              target="_blank"
              rel="noreferrer"
              className="text-[#166616] underline hover:opacity-80"
            >
              Terms of Service
            </a>{' '}
            and{' '}
            <a
              href="https://opentrace.africa/policies/ask-adza-privacy-policy/"
              target="_blank"
              rel="noreferrer"
              className="text-[#166616] underline hover:opacity-80"
            >
              Privacy Policy
            </a>
            . Powered by OpenTrace Africa.
          </p>
        </div>
      </div>

      {/* Right Side - Image */}
      <div className="hidden lg:block lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 bg-[#166616] mix-blend-multiply opacity-40"></div>
        <img
          src={loginImage}
          alt="Ask ADZA Agricultural Intelligence"
          className="w-full h-full object-cover saturate-150 brightness-75"
          style={{ filter: 'sepia(0.3) hue-rotate(-20deg)' }}
        />
      </div>


      {/* Maintenance Modal */}
      <Dialog open={maintenanceModalOpen} onOpenChange={setMaintenanceModalOpen}>
        <DialogContent className="sm:max-w-md border-[#166616]/20 p-0 overflow-hidden [&>button]:text-white [&>button]:hover:bg-white/15">
          <div className="bg-[#166616] px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white">
                <img src="/OpenTrace-Favicon.png" alt="Ask ADZA" className="h-9 w-9" />
              </div>
              <div className="leading-tight text-white">
                <div className="text-lg">Ask ADZA</div>
                <div className="text-[10px] text-white/70">By OpenTrace Africa</div>
              </div>
            </div>
          </div>
          <div className="space-y-5 px-6 pb-6">
            <DialogHeader className="text-left">
              <DialogTitle className="text-2xl text-neutral-900">System Maintenance</DialogTitle>
              <DialogDescription className="space-y-3 text-sm leading-relaxed text-neutral-600">
                <span className="block">Our system intelligence is currently being updated.</span>
                <span className="block">
                  Please check back later as we continue improving Ask ADZA to provide a better experience.
                </span>
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" className="w-full bg-[#166616] text-white hover:bg-[#0f4d0f] sm:w-auto">
                  Close
                </Button>
              </DialogClose>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Forgot Password Modal */}
      <Dialog open={forgotPasswordOpen} onOpenChange={setForgotPasswordOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset password</DialogTitle>
            <DialogDescription>
              Enter your account email and we will send password reset instructions.
            </DialogDescription>
          </DialogHeader>

          {forgotPasswordSent ? (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              Password reset instructions sent. Check your email for the reset link.
            </div>
          ) : (
            <div className="space-y-3">
              <Label htmlFor="forgot-email" className="text-neutral-700 text-sm">
                Email Address
              </Label>
              <Input
                id="forgot-email"
                type="email"
                value={forgotPasswordEmail}
                onChange={(e) => setForgotPasswordEmail(e.target.value)}
                placeholder="Enter your email"
                className="h-11 bg-white text-neutral-900 placeholder:text-neutral-400 border-neutral-200"
              />
            </div>
          )}

          <DialogFooter>
            {!forgotPasswordSent ? (
              <Button type="button" className="bg-[#166616] hover:bg-[#0f4d0f] text-white" onClick={handleForgotPassword}>Request reset</Button>
            ) : (
              <Button type="button" onClick={() => setForgotPasswordOpen(false)}>
                Done
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
