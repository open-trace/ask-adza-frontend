import { useMemo, useState } from 'react';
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
    <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1b1c1d] p-6 space-y-4">
      <h1 className="text-2xl font-semibold">Reset Password</h1>
      {success ? <>
        <p className="text-sm text-[#166616]">{success}</p>
        <Button className="w-full bg-[#166616] text-white" onClick={() => (window.location.href = '/')}>Return to Sign In</Button>
      </> : <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="new">New Password</Label><Input id="new" type="password" value={newPassword} onChange={(e)=>setNewPassword(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="confirm">Confirm Password</Label><Input id="confirm" type="password" value={confirmPassword} onChange={(e)=>setConfirmPassword(e.target.value)} /></div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button disabled={loading} className="w-full bg-[#166616] text-white">{loading ? 'Resetting...' : 'Reset Password'}</Button>
      </form>}
    </div>
  </div>;
}
