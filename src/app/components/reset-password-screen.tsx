import { useMemo, useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { resetPassword } from '../../services/auth';
import { handleApiError } from '../../services/api';
import { AuthOptionsButton } from './auth-options-button';

const isValidPassword = (password: string) =>
  password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password);

export function ResetPasswordScreen() {
  const token = useMemo(() => new URLSearchParams(window.location.search).get('token') || '', []);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token) return setError('Invalid or missing reset token.');
    if (!isValidPassword(newPassword)) return setError('Password must be at least 8 characters and include uppercase, lowercase, and a number.');
    if (newPassword !== confirmPassword) return setError('Passwords do not match.');

    setLoading(true);
    try {
      const response = await resetPassword({ token, newPassword });
      setSuccess(response.message || 'Password reset successful.');
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return <div className="min-h-screen bg-neutral-50 dark:bg-[#131314] flex items-center justify-center p-6 relative">
    <AuthOptionsButton />
    <div className="w-full max-w-md rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1b1c1d] p-6 md:p-8 space-y-5 shadow-sm">
      <h1 className="text-2xl font-semibold text-neutral-900 dark:text-white">Reset Password</h1>
      {success ? <>
        <p className="text-sm text-[#166616]">{success}</p>
        <Button className="w-full bg-[#166616] text-white" onClick={() => (window.location.href = '/')}>Return to Sign In</Button>
      </> : <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="new" className="text-neutral-700 dark:text-neutral-200 text-sm">New Password</Label><div className="relative"><Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" /><Input id="new" type={showNewPassword ? 'text' : 'password'} value={newPassword} onChange={(e)=>setNewPassword(e.target.value)} className="h-12 pl-12 pr-12 bg-white dark:bg-[#1f2021] text-neutral-900 dark:text-white border-neutral-200 dark:border-neutral-700 focus:border-[#166616] focus:ring-[#166616]/20 rounded-xl" /><button type="button" onClick={() => setShowNewPassword((prev) => !prev)} className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200">{showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button></div></div>
        <div className="space-y-2"><Label htmlFor="confirm" className="text-neutral-700 dark:text-neutral-200 text-sm">Confirm Password</Label><div className="relative"><Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" /><Input id="confirm" type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e)=>setConfirmPassword(e.target.value)} className="h-12 pl-12 pr-12 bg-white dark:bg-[#1f2021] text-neutral-900 dark:text-white border-neutral-200 dark:border-neutral-700 focus:border-[#166616] focus:ring-[#166616]/20 rounded-xl" /><button type="button" onClick={() => setShowConfirmPassword((prev) => !prev)} className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200">{showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button></div></div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button disabled={loading} className="w-full bg-[#166616] text-white">{loading ? 'Resetting...' : 'Reset Password'}</Button>
      </form>}
    </div>
  </div>;
}
