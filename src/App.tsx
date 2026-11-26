import { useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from './api/client';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { CitizenPortal } from './components/CitizenPortal';
import { LawyerDashboard } from './components/LawyerDashboard';
import { LoginPage } from './components/LoginPage';
import { TopBar, type NavTabItem } from './components/TopBar';
import { LANGUAGE_LABELS, TRANSLATIONS } from './i18n/translations';
import type { SafeUser, SupportedLanguage, ThemePalette, UserRole } from './types';

const THEME_KEY = 'nyayavoice_theme_palette';

export default function App() {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [theme, setTheme] = useState<ThemePalette>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'green' || saved === 'yellow' || saved === 'purple') return saved;
    } catch {
      // Ignore storage error
    }
    return 'purple';
  });
  const [bootstrapping, setBootstrapping] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [citizenTab, setCitizenTab] = useState<'guidance' | 'lawyers' | 'bookings'>('guidance');
  const [lawyerTab, setLawyerTab] = useState<'requests' | 'slots' | 'profile'>('requests');
  const [adminTab, setAdminTab] = useState<'verify' | 'knowledge' | 'weights' | 'overview'>('verify');

  const t = TRANSLATIONS[language];

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  useEffect(() => {
    bootstrapSession();
  }, []);

  async function bootstrapSession() {
    setBootstrapping(true);
    try {
      const existingToken = getStoredToken();
      if (existingToken) {
        const res = await apiRequest<{ user: SafeUser }>('/api/auth/me');
        handleUserAuthenticated(res.user);
      }
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setBootstrapping(false);
    }
  }

  function handleUserAuthenticated(authedUser: SafeUser) {
    setUser(authedUser);
    setLanguage(authedUser.preferredLanguage);
    if (authedUser.role === 'admin') {
      if (authedUser.adminLevel === 'kb_admin') {
        setAdminTab('knowledge');
      } else {
        setAdminTab('verify');
      }
    } else if (authedUser.role === 'lawyer') {
      setLawyerTab('requests');
    } else {
      setCitizenTab('guidance');
    }
  }

  function handleLanguageSwitch(nextLang: SupportedLanguage) {
    setLanguage(nextLang);
    if (user) {
      apiRequest('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ preferredLanguage: nextLang }),
      }).catch(() => {});
    }
  }

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
    setAuthModalOpen(false);
  }

  if (bootstrapping) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--nv-canvas)] text-[var(--nv-ink)]">
        <p className="text-sm text-slate-600">Loading NyayaVoice...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        language={language}
        onChangeLanguage={handleLanguageSwitch}
        theme={theme}
        onChangeTheme={setTheme}
        onAuthenticated={handleUserAuthenticated}
      />
    );
  }

  const role: UserRole = user.role;

  const navTabs: NavTabItem[] =
    role === 'lawyer'
      ? [
          { id: 'requests', label: t.lawyerTabRequests },
          { id: 'slots', label: t.lawyerTabSlots },
          { id: 'profile', label: t.lawyerTabProfile },
        ]
      : role === 'admin'
      ? [
          { id: 'verify', label: t.adminTabVerify },
          { id: 'knowledge', label: t.adminTabKnowledge },
          { id: 'weights', label: t.adminTabWeights },
          { id: 'overview', label: t.adminTabOverview },
        ]
      : [
          { id: 'guidance', label: t.citizenTabGuidance },
          { id: 'lawyers', label: t.citizenTabLawyers },
          { id: 'bookings', label: t.citizenTabBookings },
        ];

  const activeTab =
    role === 'lawyer' ? lawyerTab : role === 'admin' ? adminTab : citizenTab;

  function handleSelectTab(tabId: string) {
    if (role === 'lawyer') {
      setLawyerTab(tabId as 'requests' | 'slots' | 'profile');
    } else if (role === 'admin') {
      setAdminTab(tabId as 'verify' | 'knowledge' | 'weights' | 'overview');
    } else {
      setCitizenTab(tabId as 'guidance' | 'lawyers' | 'bookings');
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--nv-canvas)] text-[var(--nv-ink)]">
      <TopBar
        brand={t.brand}
        tabs={navTabs}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        user={user}
        actionLabel={t.accountAction}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      {/* Workspace Controls Bar: Active Role Access Badge, Theme Switch & 4-Language Selector */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold text-[var(--nv-primary)]">
              {user.role === 'admin'
                ? user.adminTitle || 'Admin Governance'
                : user.role === 'lawyer'
                ? 'Verified Advocate Workspace'
                : 'Citizen Voice Assistant Workspace'}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <button
              type="button"
              onClick={handleLogout}
              className="text-slate-600 hover:text-red-700 font-medium underline"
            >
              {t.signOut}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Theme Palette Selector */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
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
                  onClick={() => setTheme(item.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    theme === item.id
                      ? 'bg-[var(--nv-primary)] text-white'
                      : 'text-slate-600 hover:text-[var(--nv-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* 4-Language Switch for Citizen Assistant */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(Object.keys(LANGUAGE_LABELS) as SupportedLanguage[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLanguageSwitch(code)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    language === code
                      ? 'bg-white text-[var(--nv-ink)] shadow-sm'
                      : 'text-slate-600 hover:text-[var(--nv-ink)]'
                  }`}
                >
                  {LANGUAGE_LABELS[code]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Role Workspace */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-8">
        {role === 'citizen' ? (
          <CitizenPortal
            user={user}
            language={language}
            activeTab={citizenTab}
            onChangeTab={setCitizenTab}
          />
        ) : role === 'lawyer' ? (
          <LawyerDashboard language={language} activeTab={lawyerTab} />
        ) : (
          <AdminDashboard user={user} language={language} activeTab={adminTab} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            NyayaVoice · Multilingual Indian Legal Guidance & Lawyer Referral
          </span>
          <span>
            Provides legal information and referrals. Does not guarantee outcomes or replace an advocate.
          </span>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        currentUser={user}
        language={language}
        onAuthenticated={handleUserAuthenticated}
        onLogout={handleLogout}
      />
    </div>
  );
}
