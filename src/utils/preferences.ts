import {AccessibilityPreferences} from '../types/communication';

const PREFERENCES_KEY = 'hastavani_preferences_v1';

export const DEFAULT_PREFERENCES: AccessibilityPreferences = {
  textSize: 'standard',
  highContrast: false,
  speechRate: 0.95,
  language: 'en-IN',
  mirrorCamera: true,
};

export function loadPreferences(): AccessibilityPreferences {
  if (typeof window === 'undefined') {
    return DEFAULT_PREFERENCES;
  }
  try {
    const raw = window.localStorage.getItem(PREFERENCES_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AccessibilityPreferences>;
    return {
      textSize:
        parsed.textSize === 'large' || parsed.textSize === 'xlarge'
          ? parsed.textSize
          : 'standard',
      highContrast: Boolean(parsed.highContrast),
      speechRate:
        typeof parsed.speechRate === 'number' &&
        parsed.speechRate >= 0.6 &&
        parsed.speechRate <= 1.4
          ? parsed.speechRate
          : DEFAULT_PREFERENCES.speechRate,
      language: typeof parsed.language === 'string' && parsed.language ? parsed.language : 'en-IN',
      mirrorCamera:
        typeof parsed.mirrorCamera === 'boolean'
          ? parsed.mirrorCamera
          : DEFAULT_PREFERENCES.mirrorCamera,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: AccessibilityPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function clearPreferences(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PREFERENCES_KEY);
  } catch {
    // Ignore storage restrictions
  }
}
