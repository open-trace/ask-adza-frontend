import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Mail, Lock, Eye, EyeOff, User, Globe2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import loginImage from '../../assets/ML-Ask-ADZA-updated2.webp';
import { forgotPassword, googleLogin, login, resendVerification, signUp } from '../../services/auth';
import { handleApiError } from '../../services/api';
import { MAINTENANCE_MODE } from '../../services/constants';
import type { User as UserType } from '../../services/types';
import { COUNTRIES } from './pricing-data';
import { GoogleSignInButton } from './google-sign-in-button';

const MAINTENANCE_MESSAGE =
  'Our system intelligence is currently being updated.\n\nPlease check back later as we continue improving Ask ADZA to provide a better experience.';
const MAINTENANCE_NOTICE =
  'Login and registration are temporarily unavailable while system updates are being completed.';

interface LoginScreenProps {
  onLogin: (user: UserType, profileComplete?: boolean) => void | Promise<void>;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  // TODO(backend): add password reset endpoints and wire this modal:
  // POST /api/auth/forgot-password and POST /api/auth/reset-password
  const [isLogin, setIsLogin] = useState(() => new
  URLSearchParams(window.location.search).get('mode') !== 'signup');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [country, setCountry] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordSent, setForgotPasswordSent] = useState(false);
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(MAINTENANCE_MODE);

  const getRegistrationMissingHint = () => {
    if (!firstName.trim() || !lastName.trim()) return "Please enter your first and last name";
    if (!country) return "Please select your country";
    if (!email.trim() || !email.includes("@")) return "Please enter a valid email address";
    if (!password) return "Please enter a password";
    if (password.length < 8) return "Password must be at least 8 characters";
    if (password !== confirmPassword) return "Passwords do not match";
    return "";
  };
  const registrationMissingHint = !isLogin ? getRegistrationMissingHint() : "";

  useEffect(() => {
    if (window.location.search.includes('deleted=true')) {
      setSuccessMessage('Account deleted successfully');
      window.history.replaceState(null, '', '/');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (MAINTENANCE_MODE) {
      showMaintenanceMessage();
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
        if (!country) {
          setError('Please select your country.');
          setIsLoading(false);
          return;
        }
        if (!COUNTRIES.includes(country)) {
          setError('Please select a valid country from the list.');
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
          country,
        });
        setIsLogin(true);
        setPassword('');
        setConfirmPassword('');
        setCountry('');
        setSuccessMessage(response.message || 'Registration successful. Please check your email/spam folder to verify your account.');
      }
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const showMaintenanceMessage = () => {
    setError(MAINTENANCE_NOTICE);
    setSuccessMessage('');
    setMaintenanceModalOpen(true);
  };



  const getGoogleErrorMessage = (err: unknown): string => {
    const message = handleApiError(err);
    if (message.toLowerCase().includes('missing')) return 'Google sign-in could not be started. Please try again.';
    if (message.toLowerCase().includes('invalid') || message.toLowerCase().includes('expired') || message.toLowerCase().includes('verified')) {
      return 'Google sign-in could not be completed. Please try again.';
    }
    return message || 'Google sign-in is unavailable right now. Please try again.';
  };

  const handleGoogleCredential = async (credential: string) => {
    if (isGoogleLoading) return;

    setError('');
    setSuccessMessage('');
    setIsGoogleLoading(true);

    try {
      const response = await googleLogin(credential);
      await onLogin(response.user, response.profileComplete);
    } catch (err) {
      setError(getGoogleErrorMessage(err));
    } finally {
      setIsGoogleLoading(false);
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
    <div className="min-h-screen flex relative w-full max-w-full overflow-x-hidden">
      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 bg-white max-w-full">
        <div className="w-full max-w-md space-y-8 overflow-hidden">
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
                  <Label htmlFor="firstName" className="text-neutral-700 text-sm">First Name <span className="text-red-500">*</span></Label>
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
                  <Label htmlFor="lastName" className="text-neutral-700 text-sm">Last Name <span className="text-red-500">*</span></Label>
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

            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="country" className="text-neutral-700 text-sm">Country <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <Globe2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                  <select
                    id="country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="h-12 w-full rounded-xl border border-neutral-200 bg-white pl-12 pr-4 text-neutral-900 focus:border-[#166616] focus:outline-none focus:ring-2 focus:ring-[#166616]/20"
                    required
                  >
                    <option value="" disabled>Select your country</option>
                    {COUNTRIES.map((countryName) => (
                      <option key={countryName} value={countryName}>{countryName}</option>
                    ))}
                  </select>
                </div>
                <p className="text-xs text-neutral-500">Note: Your country cannot be changed once saved.</p>
              </div>
            )}

            {/* Email Input */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-neutral-700 text-sm">Email Address{!isLogin && <span className="text-red-500 ml-0.5">*</span>}</Label>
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
              <Label htmlFor="password" className="text-neutral-700 text-sm">Password{!isLogin && <span className="text-red-500 ml-0.5">*</span>}</Label>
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
                <Label htmlFor="confirmPassword" className="text-neutral-700 text-sm">Confirm Password <span className="text-red-500">*</span></Label>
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
            {successMessage && (
              <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-2 space-y-2">
                <p>{successMessage}</p>
                {isLogin && successMessage.toLowerCase().includes('verify') && <Button type="button" variant="outline" onClick={handleResendVerification}>Resend verification email</Button>}
              </div>
            )}

            {MAINTENANCE_MODE && (
              <div className="text-sm text-[#166616] bg-[#166616]/10 border border-[#166616]/20 rounded-lg px-4 py-3">
                {MAINTENANCE_NOTICE}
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
            <div onClick={MAINTENANCE_MODE ? showMaintenanceMessage : undefined}>
              <Button
                type="submit"
                className="w-full h-12 bg-[#166616] hover:bg-[#0f4d0f] text-white rounded-xl transition-colors shadow-sm disabled:bg-neutral-300 disabled:text-neutral-500"
                disabled={isLoading || MAINTENANCE_MODE || (!isLogin && !!registrationMissingHint)}
              >
                {isLoading ? 'Loading...' : isLogin ? 'Sign In' : 'Create Account'}
              </Button>
              {!isLogin && registrationMissingHint && (
                <p className="text-xs text-neutral-500 mt-2 text-center">
                  {registrationMissingHint}
                </p>
              )}
            </div>
            
            {/* Error Message */}
            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2 mt-2">
                {error}
              </div>
            )}
          </form>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-neutral-200" />
              <span className="text-xs text-neutral-400">or</span>
              <div className="h-px flex-1 bg-neutral-200" />
            </div>
            <GoogleSignInButton
              onCredential={handleGoogleCredential}
              disabled={isLoading || isGoogleLoading}
              text={isLogin ? 'signin_with' : 'signup_with'}
            />
            {isGoogleLoading && <p className="text-center text-sm text-neutral-500">Completing Google sign-in...</p>}
          </div>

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
      {MAINTENANCE_MODE && (
        <Dialog open={maintenanceModalOpen} onOpenChange={setMaintenanceModalOpen}>
          <DialogContent className="sm:max-w-md border-[#166616]/20">
            <DialogHeader className="items-center text-center">
              <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-[#166616]/10">
                <img
                  src="/OpenTrace-Favicon.png"
                  alt="Ask ADZA"
                  className="h-10 w-10"
                />
              </div>
              <DialogTitle className="text-2xl text-neutral-900">System Maintenance</DialogTitle>
              <DialogDescription className="whitespace-pre-line text-center text-neutral-600 leading-relaxed">
                {MAINTENANCE_MESSAGE}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="sm:justify-center">
              <DialogClose asChild>
                <Button type="button" className="w-full bg-[#166616] hover:bg-[#0f4d0f] text-white sm:w-auto">
                  Close
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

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



