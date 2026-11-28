import {useEffect, useState} from 'react';
import {AccessibilitySettingsView} from './components/AccessibilitySettingsView';
import {ConversationWorkspace} from './components/ConversationWorkspace';
import {Header} from './components/Header';
import {LandingPage} from './components/LandingPage';
import {QuickCommunicationView} from './components/QuickCommunicationView';
import {SignLibraryView} from './components/SignLibraryView';
import {AccessibilityPreferences, AppView} from './types/communication';
import {
  clearPreferences,
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
} from './utils/preferences';
import {stopSpeaking} from './utils/speechService';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'workspace';
      }
    }
    return 'landing';
  });
  const [workspaceFocus, setWorkspaceFocus] = useState<'gesture' | 'voice' | undefined>(undefined);
  const [preferences, setPreferences] = useState<AccessibilityPreferences>(() => loadPreferences());
  const [sessionEndedNotice, setSessionEndedNotice] = useState<string | null>(null);
  const [sessionKey, setSessionKey] = useState<number>(1);

  useEffect(() => {
    savePreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    const root = document.documentElement;
    if (preferences.highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }

    if (preferences.textSize === 'large') {
      root.style.fontSize = '18px';
    } else if (preferences.textSize === 'xlarge') {
      root.style.fontSize = '20px';
    } else {
      root.style.fontSize = '16px';
    }
  }, [preferences.highContrast, preferences.textSize]);

  const handleStartWorkspace = (focus?: 'gesture' | 'voice') => {
    setSessionEndedNotice(null);
    setWorkspaceFocus(focus);
    setActiveView('workspace');
  };

  const handleEndConversation = (spokenByVoiceCommand = false) => {
    stopSpeaking();
    setSessionKey((prev) => prev + 1);
    setWorkspaceFocus(undefined);
    setActiveView('landing');
    setSessionEndedNotice(
      spokenByVoiceCommand
        ? 'Conversation ended by voice command. Temporary session history has been cleared.'
        : 'Conversation ended. Temporary session history has been cleared.'
    );
  };

  const handleResetAll = () => {
    stopSpeaking();
    clearPreferences();
    setPreferences(DEFAULT_PREFERENCES);
    setSessionKey((prev) => prev + 1);
    setActiveView('landing');
    setSessionEndedNotice('Preferences and temporary session state have been reset.');
  };

  return (
    <div className="min-h-screen bg-[var(--color-ivory)] text-[var(--color-navy)] flex flex-col">
      <Header
        activeView={activeView}
        onNavigate={(view) => {
          setSessionEndedNotice(null);
          setActiveView(view);
        }}
        onStartConversation={() => handleStartWorkspace()}
        onEndConversation={() => handleEndConversation(false)}
      />

      <div className="flex-1">
        {activeView === 'landing' && (
          <LandingPage
            language={preferences.language}
            speechRate={preferences.speechRate}
            sessionEndedNotice={sessionEndedNotice}
            onDismissNotice={() => setSessionEndedNotice(null)}
            onStartWorkspace={handleStartWorkspace}
            onNavigate={(view) => setActiveView(view)}
          />
        )}

        {activeView === 'workspace' && (
          <ConversationWorkspace
            key={sessionKey}
            preferences={preferences}
            initialFocus={workspaceFocus}
            onUpdatePreferences={setPreferences}
            onEndConversation={handleEndConversation}
          />
        )}

        {activeView === 'quick' && (
          <QuickCommunicationView
            language={preferences.language}
            speechRate={preferences.speechRate}
          />
        )}

        {activeView === 'signs' && (
          <SignLibraryView
            language={preferences.language}
            speechRate={preferences.speechRate}
            onStartWorkspace={() => handleStartWorkspace('gesture')}
          />
        )}

        {activeView === 'settings' && (
          <AccessibilitySettingsView
            preferences={preferences}
            onUpdatePreferences={setPreferences}
            onResetAll={handleResetAll}
          />
        )}
      </div>

      <footer className="hidden md:block border-t border-[var(--color-hairline)] bg-[var(--color-ivory-deep)]/60 py-5 px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--color-navy-muted)]">
          <span>
            HastaVani · Because Every Voice Deserves to Be Heard · Local browser processing, no
            stored recordings
          </span>
          <span>Hackathon Prototype · 30 Rule-Based Camera Classes · 52-Entry ISL Guide · Offline Cards</span>
        </div>
      </footer>
    </div>
  );
}
