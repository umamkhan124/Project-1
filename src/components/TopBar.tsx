import type { SafeUser } from '../types';

export interface NavTabItem {
  id: string;
  label: string;
}

interface TopBarProps {
  brand: string;
  tabs: NavTabItem[];
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  user: SafeUser | null;
  actionLabel: string;
  onOpenAuth: () => void;
}

export function TopBar({
  brand,
  tabs,
  activeTab,
  onSelectTab,
  user,
  actionLabel,
  onOpenAuth,
}: TopBarProps) {
  return (
    <header className="bg-[var(--nv-header-bg)] text-white border-b border-[var(--nv-header-border)]">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line wordmark */}
        <button
          type="button"
          onClick={() => tabs[0] && onSelectTab(tabs[0].id)}
          className="font-display text-xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nv-accent)] rounded"
        >
          {brand}
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`text-sm font-medium py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nv-accent)] ${
                  isActive
                    ? 'text-white border-[var(--nv-accent)]'
                    : 'text-white/75 border-transparent hover:text-white hover:border-white/30'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-4 py-2 text-xs font-semibold text-[var(--nv-accent-text)] bg-[var(--nv-accent)] hover:bg-[var(--nv-accent-hover)] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {user ? user.name : actionLabel}
          </button>
        </div>
      </div>

      {/* Mobile tab strip */}
      <nav
        className="md:hidden px-4 pb-3 flex items-center gap-4 overflow-x-auto border-t border-white/10 pt-2"
        aria-label="Mobile navigation"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`text-xs font-medium pb-1 border-b-2 whitespace-nowrap shrink-0 ${
                isActive ? 'text-white border-[var(--nv-accent)]' : 'text-white/75 border-transparent'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
