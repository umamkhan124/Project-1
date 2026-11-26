import { useState, type FormEvent } from 'react';
import { X, ShieldCheck, Mic, Scale } from 'lucide-react';
import { apiRequest, setStoredToken } from '../api/client';
import { PRACTICE_CATEGORIES } from '../i18n/translations';
import type { PracticeCategory, SafeUser, SupportedLanguage } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: SafeUser | null;
  language: SupportedLanguage;
  onAuthenticated: (user: SafeUser) => void;
  onLogout: () => void;
}

export function AuthModal({
  isOpen,
  onClose,
  currentUser,
  language,
  onAuthenticated,
  onLogout,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'citizen' | 'lawyer'>('citizen');
  const [city, setCity] = useState('Delhi');
  const [budgetMax, setBudgetMax] = useState('1500');
  const [barCouncilId, setBarCouncilId] = useState('');
  const [feeMin, setFeeMin] = useState('700');
  const [feeMax, setFeeMax] = useState('1500');
  const [experienceYears, setExperienceYears] = useState('5');
  const [selectedAreas, setSelectedAreas] = useState<PracticeCategory[]>(['Tenancy & Rent']);
  const [languagesSpoken, setLanguagesSpoken] = useState('Hindi, English');
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  async function handleDemoSwitch(demoEmail: string) {
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: SafeUser }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail }),
      });
      setStoredToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to switch account.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await apiRequest<{ token: string; user: SafeUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setStoredToken(res.token);
        onAuthenticated(res.user);
        onClose();
      } else {
        const res = await apiRequest<{ token: string; user: SafeUser }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name,
            email,
            password,
            role,
            preferredLanguage: language,
            city,
            budgetMax: Number(budgetMax) || 1500,
            barCouncilId,
            practiceAreas: selectedAreas,
            languages: languagesSpoken
              .split(',')
              .map((l) => l.trim())
              .filter(Boolean),
            feeMin: Number(feeMin) || 700,
            feeMax: Number(feeMax) || 1500,
            experienceYears: Number(experienceYears) || 3,
            bio,
          }),
        });
        setStoredToken(res.token);
        onAuthenticated(res.user);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  function togglePracticeArea(area: PracticeCategory) {
    setSelectedAreas((prev) =>
      prev.includes(area) ? (prev.length > 1 ? prev.filter((a) => a !== area) : prev) : [...prev, area]
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl p-6 shadow-xl my-8">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 id="auth-modal-title" className="font-display text-xl font-semibold text-[var(--nv-ink)]">
              Switch Account or Sign Out
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {currentUser
                ? `${currentUser.name} · ${currentUser.adminTitle || currentUser.role.toUpperCase()} · ${currentUser.email}`
                : 'Sign in or switch demo accounts.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Demo Persona Switcher */}
        <div className="mt-5 space-y-3">
          <p className="text-xs font-semibold text-slate-500">
            Admin Governance Tier (Distinct Access Levels)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { name: 'Umam Khan', email: 'umam.khan@nyayavoice.in', role: 'Super Admin' },
              { name: 'R Keerthana Sai', email: 'keerthana.sai@nyayavoice.in', role: 'Verification Admin' },
              { name: 'Shivani Chandrol', email: 'shivani.chandrol@nyayavoice.in', role: 'KB & Ranking Admin' },
            ].map((adm) => (
              <button
                key={adm.email}
                type="button"
                disabled={loading}
                onClick={() => handleDemoSwitch(adm.email)}
                className="flex items-center gap-2 p-2.5 text-left border border-slate-200 rounded-lg hover:border-[var(--nv-primary)] transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-[var(--nv-primary)] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--nv-ink)] truncate">{adm.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{adm.role}</div>
                </div>
              </button>
            ))}
          </div>

          <p className="text-xs font-semibold text-slate-500 pt-1">
            Citizens & Lawyers
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDemoSwitch('citizen@nyayavoice.in')}
              className="flex items-center gap-2 p-2.5 text-left border border-slate-200 rounded-lg hover:border-[#15803D]"
            >
              <Mic className="w-4 h-4 text-[#15803D] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--nv-ink)] truncate">Aarav Sharma</div>
                <div className="text-[11px] text-slate-500">Citizen · Hindi</div>
              </div>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDemoSwitch('ananya.k@nyayavoice.in')}
              className="flex items-center gap-2 p-2.5 text-left border border-slate-200 rounded-lg hover:border-[#15803D]"
            >
              <Mic className="w-4 h-4 text-[#15803D] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--nv-ink)] truncate">Ananya Kulkarni</div>
                <div className="text-[11px] text-slate-500">Citizen · Marathi</div>
              </div>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDemoSwitch('lawyer@nyayavoice.in')}
              className="flex items-center gap-2 p-2.5 text-left border border-slate-200 rounded-lg hover:border-[#EAB308]"
            >
              <Scale className="w-4 h-4 text-[#B47B08] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--nv-ink)] truncate">Adv. Meera D.</div>
                <div className="text-[11px] text-slate-500">Verified Lawyer</div>
              </div>
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'login' ? 'bg-white text-[var(--nv-ink)] shadow-sm' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'register' ? 'bg-white text-[var(--nv-ink)] shadow-sm' : 'text-slate-600'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {mode === 'register' && (
            <>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRole('citizen')}
                  className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg border ${
                    role === 'citizen'
                      ? 'border-[#15803D] bg-emerald-50 text-[#15803D]'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Citizen / User
                </button>
                <button
                  type="button"
                  onClick={() => setRole('lawyer')}
                  className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg border ${
                    role === 'lawyer'
                      ? 'border-[var(--nv-primary)] bg-purple-50 text-[var(--nv-primary)]'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Lawyer / Advocate
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {mode === 'register' && role === 'citizen' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Typical Consultation Budget (₹)
              </label>
              <input
                type="number"
                min={300}
                step={100}
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          )}

          {mode === 'register' && role === 'lawyer' && (
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Bar Council ID</label>
                  <input
                    type="text"
                    required
                    value={barCouncilId}
                    onChange={(e) => setBarCouncilId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Languages</label>
                  <input
                    type="text"
                    value={languagesSpoken}
                    onChange={(e) => setLanguagesSpoken(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Min Fee (₹)</label>
                  <input
                    type="number"
                    value={feeMin}
                    onChange={(e) => setFeeMin(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Max Fee (₹)</label>
                  <input
                    type="number"
                    value={feeMax}
                    onChange={(e) => setFeeMax(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Experience</label>
                  <input
                    type="number"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRACTICE_CATEGORIES.map((area) => {
                  const active = selectedAreas.includes(area);
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => togglePracticeArea(area)}
                      className={`px-2.5 py-1 text-xs rounded-md border ${
                        active
                          ? 'bg-[var(--nv-primary)] text-white border-[var(--nv-primary)]'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {area}
                    </button>
                  );
                })}
              </div>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Advocate bio..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-2">
            {currentUser ? (
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="text-xs font-semibold text-red-700 hover:underline"
              >
                Sign out to Login Page
              </button>
            ) : (
              <span className="text-xs text-slate-500">Demo password: Nyaya@2026</span>
            )}
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[var(--nv-primary)] hover:bg-[var(--nv-primary-hover)] rounded-lg transition-colors disabled:opacity-60"
            >
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Register & Continue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
