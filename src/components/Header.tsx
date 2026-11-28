import React from 'react';
import {BookOpen, Home, LayoutGrid, MessageSquare, Settings} from 'lucide-react';
import {AppView} from '../types/communication';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onStartConversation: () => void;
  onEndConversation: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  onStartConversation,
  onEndConversation,
}) => {
  const navItems: {id: AppView; label: string}[] = [
    {id: 'landing', label: 'Home'},
    {id: 'workspace', label: 'Workspace'},
    {id: 'quick', label: 'Quick Cards'},
    {id: 'signs', label: 'Sign Guide'},
    {id: 'settings', label: 'Accessibility'},
  ];

  return (
    <>
      <header className="sticky top-0 z-30 h-[56px] md:h-16 bg-[var(--color-ivory)]/95 backdrop-blur-md border-b border-[var(--color-hairline)]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-xl font-bold tracking-tight text-[var(--color-navy)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            HastaVani
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--color-navy-muted)]"
          >
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-[var(--color-teal)] border-[var(--color-teal)] font-semibold'
                      : 'border-transparent hover:text-[var(--color-navy)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {activeView === 'workspace' ? (
              <button
                type="button"
                onClick={onEndConversation}
                className="min-h-[40px] px-4 py-2 text-sm font-semibold rounded-xl bg-[#B42318] text-white hover:bg-[#911C13] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                End Conversation
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartConversation}
                className="min-h-[40px] px-4 py-2 text-sm font-semibold rounded-xl bg-[var(--color-teal)] text-white hover:bg-[var(--color-teal-dark)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Start Conversation
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Thumb-Zone Navigation (5 tabs, <= 15% aggregate sticky height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[var(--color-hairline)] grid grid-cols-5 items-center"
      >
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          aria-current={activeView === 'landing' ? 'page' : undefined}
          className={`min-h-[48px] flex flex-col items-center justify-center ${
            activeView === 'landing' ? 'text-[var(--color-teal)] font-semibold' : 'text-[var(--color-navy-muted)]'
          }`}
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] mt-0.5 leading-none">Home</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('workspace')}
          aria-current={activeView === 'workspace' ? 'page' : undefined}
          className={`min-h-[48px] flex flex-col items-center justify-center ${
            activeView === 'workspace' ? 'text-[var(--color-teal)] font-semibold' : 'text-[var(--color-navy-muted)]'
          }`}
        >
          <MessageSquare className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] mt-0.5 leading-none">Converse</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('quick')}
          aria-current={activeView === 'quick' ? 'page' : undefined}
          className={`min-h-[48px] flex flex-col items-center justify-center ${
            activeView === 'quick' ? 'text-[var(--color-teal)] font-semibold' : 'text-[var(--color-navy-muted)]'
          }`}
        >
          <LayoutGrid className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] mt-0.5 leading-none">Cards</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('signs')}
          aria-current={activeView === 'signs' ? 'page' : undefined}
          className={`min-h-[48px] flex flex-col items-center justify-center ${
            activeView === 'signs' ? 'text-[var(--color-teal)] font-semibold' : 'text-[var(--color-navy-muted)]'
          }`}
        >
          <BookOpen className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] mt-0.5 leading-none">Signs</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          aria-current={activeView === 'settings' ? 'page' : undefined}
          className={`min-h-[48px] flex flex-col items-center justify-center ${
            activeView === 'settings' ? 'text-[var(--color-teal)] font-semibold' : 'text-[var(--color-navy-muted)]'
          }`}
        >
          <Settings className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] mt-0.5 leading-none">Settings</span>
        </button>
      </nav>
    </>
  );
};
