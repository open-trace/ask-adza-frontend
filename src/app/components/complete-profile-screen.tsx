import { useState } from 'react';
import { Globe2 } from 'lucide-react';
import { setUserCountry } from '../../services/auth';
import { handleApiError } from '../../services/api';
import type { User } from '../../services/types';
import { COUNTRIES } from './pricing-data';
import { Button } from './ui/button';
import { Label } from './ui/label';

export function CompleteProfileScreen({ onComplete }: { onComplete: (user: User) => void | Promise<void> }) {
  const [country, setCountry] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!country || !COUNTRIES.includes(country)) {
      setError('Please select a valid country from the list.');
      return;
    }

    try {
      setIsSaving(true);
      const response = await setUserCountry(country);
      await onComplete(response.user);
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-6">
      <div className="w-full max-w-md space-y-8 rounded-3xl border border-neutral-200 bg-white p-8 shadow-sm">
        <div className="space-y-3 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#166616]/10 text-[#166616]">
            <Globe2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-3xl text-neutral-900 tracking-tight">Complete your profile</h1>
            <p className="mt-2 text-neutral-500">Select your country to continue.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="profile-country" className="text-neutral-700 text-sm">Country</Label>
            <select
              id="profile-country"
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              disabled={isSaving}
              className="h-12 w-full rounded-xl border border-neutral-200 bg-white px-4 text-neutral-900 focus:border-[#166616] focus:outline-none focus:ring-2 focus:ring-[#166616]/20 disabled:cursor-not-allowed disabled:opacity-70"
              required
            >
              <option value="" disabled>Select your country</option>
              {COUNTRIES.map((countryName) => (
                <option key={countryName} value={countryName}>{countryName}</option>
              ))}
            </select>
            <p className="text-xs text-neutral-500 mt-1">Note: Your country cannot be changed once saved.</p>
          </div>

          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</div>}

          <Button type="submit" disabled={isSaving} className="w-full h-12 bg-[#166616] hover:bg-[#0f4d0f] text-white rounded-xl">
            {isSaving ? 'Saving...' : 'Continue'}
          </Button>
        </form>
      </div>
    </div>
  );
}

