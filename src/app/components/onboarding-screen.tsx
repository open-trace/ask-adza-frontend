import { useState } from 'react';
import { UserCircle, LogOut } from 'lucide-react';
import { submitOnboarding } from '../../services/auth';
import { handleApiError } from '../../services/api';
import type { User } from '../../services/types';
import { Button } from './ui/button';
import { Label } from './ui/label';

const ROLES = [
  'Farmer',
  'Cooperative Leader',
  'Extension Agent',
  'Policy Analyst',
  'Government Official',
  'NGO / Development Practitioner',
  'Researcher / Academic',
  'Agribusiness Professional',
  'Financial / Investment Analyst',
  'Consultant',
  'Student',
  'Journalist / Media Professional',
  'Technology / Data Professional',
  'Other'
];

export function OnboardingScreen({ user, onComplete, onLogout }: { user: User, onComplete: (user: User) => void | Promise<void>, onLogout: () => void }) {
  const [role, setRole] = useState('');
  const [organization, setOrganization] = useState('');
  const [intendedUsage, setIntendedUsage] = useState('');
  const [privacyPolicy, setPrivacyPolicy] = useState(false);
  const [termsOfUse, setTermsOfUse] = useState(false);
  const [knowledgeCentre, setKnowledgeCentre] = useState(false);
  
  const [error, setError] = useState('');
  const [missingBoxes, setMissingBoxes] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setMissingBoxes([]);

    try {
      setIsSaving(true);
      const response = await submitOnboarding({
        role,
        organization: organization.trim() ? organization.trim() : null,
        intendedUsage,
        acknowledgements: {
          privacyPolicy,
          termsOfUse,
          knowledgeCentre
        }
      });
      await onComplete(response.user);
    } catch (err: any) {
      if (err.missing && Array.isArray(err.missing)) {
        setMissingBoxes(err.missing);
      }
      setError(handleApiError(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-6">
      <div className="w-full max-w-xl space-y-8 rounded-3xl border border-neutral-200 bg-white p-8 shadow-sm my-8">
        <div className="flex justify-between items-start">
          <div className="space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#166616]/10 text-[#166616]">
              <UserCircle className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl text-neutral-900 tracking-tight">Welcome to Ask ADZA</h1>
              <p className="mt-2 text-neutral-500">Please complete your profile to continue.</p>
            </div>
          </div>
          <button 
            type="button" 
            onClick={onLogout}
            className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-neutral-500 text-sm">Name</Label>
              <div className="h-11 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 flex items-center text-neutral-700 cursor-not-allowed">
                {user?.name || 'Unknown'}
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-neutral-500 text-sm">Email</Label>
              <div className="h-11 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 flex items-center text-neutral-700 cursor-not-allowed truncate">
                {user?.email || 'Unknown'}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ob-role" className="text-neutral-700 text-sm">Role / Profession *</Label>
              <select
                id="ob-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                disabled={isSaving}
                className={`h-12 w-full rounded-xl border px-4 text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#166616]/20 disabled:cursor-not-allowed disabled:opacity-70 ${
                  error && error.toLowerCase().includes('role') ? 'border-red-500 bg-red-50 focus:border-red-500' : 'border-neutral-200 bg-white focus:border-[#166616]'
                }`}
                required
              >
                <option value="" disabled>Select your role</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ob-org" className="text-neutral-700 text-sm">Organization (Optional)</Label>
              <input
                type="text"
                id="ob-org"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                maxLength={191}
                disabled={isSaving}
                placeholder="e.g. Green Valley Cooperative"
                className={`h-12 w-full rounded-xl border px-4 text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#166616]/20 disabled:cursor-not-allowed disabled:opacity-70 ${
                  error && error.toLowerCase().includes('organization') ? 'border-red-500 bg-red-50 focus:border-red-500' : 'border-neutral-200 bg-white focus:border-[#166616]'
                }`}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="ob-usage" className="text-neutral-700 text-sm">Intended Usage *</Label>
              <textarea
                id="ob-usage"
                value={intendedUsage}
                onChange={(e) => setIntendedUsage(e.target.value)}
                disabled={isSaving}
                minLength={10}
                maxLength={2000}
                rows={3}
                placeholder="Briefly describe how you plan to use Ask ADZA (e.g. Tracking maize prices for our members)"
                className={`w-full rounded-xl border p-4 text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#166616]/20 disabled:cursor-not-allowed disabled:opacity-70 resize-none ${
                  error && error.toLowerCase().includes('usage') ? 'border-red-500 bg-red-50 focus:border-red-500' : 'border-neutral-200 bg-white focus:border-[#166616]'
                }`}
                required
              />
              {intendedUsage && intendedUsage.length < 10 && (
                <p className="text-xs text-red-600">Please enter at least 10 characters.</p>
              )}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-neutral-100">
            <h3 className="font-medium text-neutral-900">Acknowledgements</h3>
            
            <label className={`flex items-start gap-3 p-3 rounded-xl border ${missingBoxes.includes('privacyPolicy') ? 'border-red-300 bg-red-50' : 'border-neutral-200 bg-neutral-50'} cursor-pointer transition-colors`}>
              <div className="mt-0.5">
                <input 
                  type="checkbox" 
                  checked={privacyPolicy} 
                  onChange={(e) => {
                    setPrivacyPolicy(e.target.checked);
                    if (e.target.checked) setMissingBoxes(prev => prev.filter(m => m !== 'privacyPolicy'));
                  }}
                  disabled={isSaving}
                  className="w-4 h-4 rounded border-neutral-300 text-[#166616] focus:ring-[#166616]"
                />
              </div>
              <span className={`text-sm ${missingBoxes.includes('privacyPolicy') ? 'text-red-800' : 'text-neutral-700'}`}>
                I've read and agree to the Privacy Policy. *
              </span>
            </label>

            <label className={`flex items-start gap-3 p-3 rounded-xl border ${missingBoxes.includes('termsOfUse') ? 'border-red-300 bg-red-50' : 'border-neutral-200 bg-neutral-50'} cursor-pointer transition-colors`}>
              <div className="mt-0.5">
                <input 
                  type="checkbox" 
                  checked={termsOfUse} 
                  onChange={(e) => {
                    setTermsOfUse(e.target.checked);
                    if (e.target.checked) setMissingBoxes(prev => prev.filter(m => m !== 'termsOfUse'));
                  }}
                  disabled={isSaving}
                  className="w-4 h-4 rounded border-neutral-300 text-[#166616] focus:ring-[#166616]"
                />
              </div>
              <span className={`text-sm ${missingBoxes.includes('termsOfUse') ? 'text-red-800' : 'text-neutral-700'}`}>
                I've read and agree to the Terms of Use. *
              </span>
            </label>

            <label className={`flex items-start gap-3 p-3 rounded-xl border ${missingBoxes.includes('knowledgeCentre') ? 'border-red-300 bg-red-50' : 'border-neutral-200 bg-neutral-50'} cursor-pointer transition-colors`}>
              <div className="mt-0.5">
                <input 
                  type="checkbox" 
                  checked={knowledgeCentre} 
                  onChange={(e) => {
                    setKnowledgeCentre(e.target.checked);
                    if (e.target.checked) setMissingBoxes(prev => prev.filter(m => m !== 'knowledgeCentre'));
                  }}
                  disabled={isSaving}
                  className="w-4 h-4 rounded border-neutral-300 text-[#166616] focus:ring-[#166616]"
                />
              </div>
              <span className={`text-sm ${missingBoxes.includes('knowledgeCentre') ? 'text-red-800' : 'text-neutral-700'}`}>
                I've reviewed the Knowledge Centre and understand Ask ADZA outputs include confidence indicators and are not professional advice. *
              </span>
            </label>
          </div>

          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{error}</div>}

          <Button type="submit" disabled={isSaving || (intendedUsage.length > 0 && intendedUsage.length < 10)} className="w-full h-12 bg-[#166616] hover:bg-[#0f4d0f] text-white rounded-xl text-base font-medium">
            {isSaving ? 'Completing Profile...' : 'Complete Profile'}
          </Button>
        </form>
      </div>
    </div>
  );
}
