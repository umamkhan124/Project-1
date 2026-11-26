import { useState, type FormEvent } from 'react';
import { Mic, Scale, ShieldCheck, UserCheck } from 'lucide-react';
import { apiRequest, setStoredToken } from '../api/client';
import { LANGUAGE_LABELS, PRACTICE_CATEGORIES } from '../i18n/translations';
import type { PracticeCategory, SafeUser, SupportedLanguage, ThemePalette } from '../types';

interface LoginPageProps {
  language: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  theme: ThemePalette;
  onChangeTheme: (theme: ThemePalette) => void;
  onAuthenticated: (user: SafeUser) => void;
}

const DEMO_ACCOUNTS = {
  admins: [
    {
      name: 'Umam Khan',
      email: 'umam.khan@nyayavoice.in',
      subtitle: 'Super Admin · Full Governance',
    },
    {
      name: 'R Keerthana Sai',
      email: 'keerthana.sai@nyayavoice.in',
      subtitle: 'Verification & Compliance Admin',
    },
    {
      name: 'Shivani Chandrol',
      email: 'shivani.chandrol@nyayavoice.in',
      subtitle: 'Knowledge Base & Ranking Admin',
    },
  ],
  lawyers: [
    {
      name: 'Adv. Meera Deshmukh',
      email: 'lawyer@nyayavoice.in',
      subtitle: 'Verified · Delhi (Hindi, Marathi, English)',
    },
    {
      name: 'Adv. Rajeshwar Nair',
      email: 'rajeshwar.nair@nyayavoice.in',
      subtitle: 'Verified · Bengaluru (Employment & Cyber)',
    },
    {
      name: 'Adv. Priya Rathore',
      email: 'priya.rathore@nyayavoice.in',
      subtitle: 'Pending Verification · Jaipur',
    },
  ],
  citizens: [
    {
      name: 'Aarav Sharma',
      email: 'citizen@nyayavoice.in',
      subtitle: 'Citizen · Delhi (Hindi Voice)',
    },
    {
      name: 'Ananya Kulkarni',
      email: 'ananya.k@nyayavoice.in',
      subtitle: 'Citizen · Mumbai (मराठी Voice)',
    },
    {
      name: 'Ravi Teja Reddy',
      email: 'ravi.teja@nyayavoice.in',
      subtitle: 'Citizen · Hyderabad (తెలుగు Voice)',
    },
  ],
};

export function LoginPage({
  language,
  onChangeLanguage,
  theme,
  onChangeTheme,
  onAuthenticated,
}: LoginPageProps) {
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

  async function handleDemoLogin(demoEmail: string) {
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: SafeUser }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail }),
      });
      setStoredToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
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
    <div className="min-h-screen flex flex-col bg-[var(--nv-canvas)] text-[var(--nv-ink)]">
      {/* Top Bar */}
      <header className="bg-[var(--nv-header-bg)] text-white border-b border-[var(--nv-header-border)]">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <span className="font-display text-xl font-semibold tracking-tight whitespace-nowrap shrink-0">
            NyayaVoice
          </span>

          <div className="flex items-center gap-3 overflow-x-auto">
            {/* Theme Palette Switch */}
            <div className="flex items-center gap-1 p-1 bg-white/10 rounded-lg shrink-0">
              {(
                [
                  { id: 'purple', label: 'Mystic Purple' },
                  { id: 'green', label: 'Emerald' },
                  { id: 'yellow', label: 'Saffron' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTheme(item.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    theme === item.id
                      ? 'bg-[var(--nv-accent)] text-[var(--nv-accent-text)] font-semibold'
                      : 'text-white/80 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Language Selector */}
            <select
              aria-label="Select interface language"
              value={language}
              onChange={(e) => onChangeLanguage(e.target.value as SupportedLanguage)}
              className="px-2.5 py-1.5 text-xs font-medium bg-white/10 text-white border border-white/20 rounded-lg focus:outline-none"
            >
              {(Object.keys(LANGUAGE_LABELS) as SupportedLanguage[]).map((code) => (
                <option key={code} value={code} className="text-slate-900">
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Platform Identity & Demo Access Switcher */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-[var(--nv-header-bg)] text-white rounded-xl p-7 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-3 max-w-lg">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight">
                NyayaVoice
              </h1>
              <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                AI-Powered Multilingual Legal Guidance & Verified Lawyer Recommendation System across English, हिंदी, मराठी, and తెలుగు.
              </p>
              <div className="pt-1 text-xs text-white/75">
                Three distinct role workspaces: Citizen Voice Assistant · Advocate Practice Desk · Tiered Admin Governance
              </div>
            </div>

            {/* Waveform Emblem inspired by Slide 1 */}
            <div
              className="w-28 h-28 rounded-full bg-white/10 flex items-center justify-center gap-1.5 shrink-0 self-center"
              aria-hidden="true"
            >
              <span className="w-1.5 h-6 rounded-full bg-[var(--nv-accent)]" />
              <span className="w-1.5 h-11 rounded-full bg-emerald-400" />
              <span className="w-1.5 h-16 rounded-full bg-[var(--nv-accent)]" />
              <span className="w-1.5 h-12 rounded-full bg-emerald-400" />
              <span className="w-1.5 h-18 rounded-full bg-[var(--nv-accent)]" />
              <span className="w-1.5 h-10 rounded-full bg-emerald-400" />
              <span className="w-1.5 h-6 rounded-full bg-[var(--nv-accent)]" />
            </div>
          </section>

          {/* Instant Demo Access by Role & Access Level */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="pb-3 border-b border-slate-200">
              <h2 className="font-display text-xl font-semibold text-[var(--nv-ink)]">
                Demo Accounts by Access Level
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Select any workspace below to sign in immediately with role-scoped permissions (standard password: <span className="font-mono">Nyaya@2026</span>).
              </p>
            </div>

            {/* Admin Access Level */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--nv-primary)]">
                <ShieldCheck className="w-4 h-4" />
                <span>Admin Governance Tier (Distinct Access Levels)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {DEMO_ACCOUNTS.admins.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin(acc.email)}
                    className="p-3 text-left border border-slate-200 rounded-lg hover:border-[var(--nv-primary)] hover:bg-purple-50/40 transition-colors"
                  >
                    <div className="text-sm font-semibold text-[var(--nv-ink)] truncate">
                      {acc.name}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{acc.subtitle}</div>
                    <div className="text-[11px] font-mono text-slate-400 mt-1 truncate">
                      {acc.email}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Citizen Access Level */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#15803D]">
                <Mic className="w-4 h-4" />
                <span>Citizen Tier (Voice Assistant, Checklists & Lawyer Matching)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {DEMO_ACCOUNTS.citizens.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin(acc.email)}
                    className="p-3 text-left border border-slate-200 rounded-lg hover:border-[#15803D] hover:bg-emerald-50/40 transition-colors"
                  >
                    <div className="text-sm font-semibold text-[var(--nv-ink)] truncate">
                      {acc.name}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{acc.subtitle}</div>
                    <div className="text-[11px] font-mono text-slate-400 mt-1 truncate">
                      {acc.email}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Lawyer Access Level */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#B47B08]">
                <Scale className="w-4 h-4" />
                <span>Lawyer Tier (Consented Requests, Slot Scheduling & Case Prep)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {DEMO_ACCOUNTS.lawyers.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin(acc.email)}
                    className="p-3 text-left border border-slate-200 rounded-lg hover:border-[#EAB308] hover:bg-amber-50/40 transition-colors"
                  >
                    <div className="text-sm font-semibold text-[var(--nv-ink)] truncate">
                      {acc.name}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{acc.subtitle}</div>
                    <div className="text-[11px] font-mono text-slate-400 mt-1 truncate">
                      {acc.email}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Sign In & Registration Form */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
            <UserCheck className="w-5 h-5 text-[var(--nv-primary)]" />
            <h2 className="font-display text-xl font-semibold text-[var(--nv-ink)]">
              {mode === 'login' ? 'Sign In to NyayaVoice' : 'Register New Account'}
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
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
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('citizen')}
                    className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg border transition-colors ${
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
                    className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg border transition-colors ${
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
                      placeholder={role === 'lawyer' ? 'Adv. Rohan Mehta' : 'Priya Verma'}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[var(--nv-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[var(--nv-primary)]"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="umam.khan@nyayavoice.in"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[var(--nv-primary)]"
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
                placeholder="Enter password (demo: Nyaya@2026)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[var(--nv-primary)]"
              />
            </div>

            {mode === 'register' && role === 'citizen' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Consultation Budget (₹)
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
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Bar Council ID
                    </label>
                    <input
                      type="text"
                      required
                      value={barCouncilId}
                      onChange={(e) => setBarCouncilId(e.target.value)}
                      placeholder="D/2190/2018"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Languages
                    </label>
                    <input
                      type="text"
                      value={languagesSpoken}
                      onChange={(e) => setLanguagesSpoken(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">Min ₹</label>
                    <input
                      type="number"
                      value={feeMin}
                      onChange={(e) => setFeeMin(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">Max ₹</label>
                    <input
                      type="number"
                      value={feeMax}
                      onChange={(e) => setFeeMax(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">Yrs Exp</label>
                    <input
                      type="number"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Practice Areas</label>
                  <div className="flex flex-wrap gap-1.5">
                    {PRACTICE_CATEGORIES.map((area) => {
                      const active = selectedAreas.includes(area);
                      return (
                        <button
                          key={area}
                          type="button"
                          onClick={() => togglePracticeArea(area)}
                          className={`px-2 py-1 text-[11px] rounded border ${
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
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Short Bio</label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[var(--nv-primary)] hover:bg-[var(--nv-primary-hover)] rounded-lg transition-colors disabled:opacity-60"
            >
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
