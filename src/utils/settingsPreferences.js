export const SETTINGS_STORAGE_KEY = 'sbs_user_settings';

export const DEFAULT_USER_SETTINGS = {
  notifications: {
    availabilityAlerts: true,
    dueDateReminders: true,
    libraryAnnouncements: false,
  },
  reading: {
    preferredLevel: 'All Levels',
    dailyGoalMinutes: 30,
  },
  aiAssistant: {
    showMatchExplanations: true,
    prioritizeAvailable: true,
    recommendationsCount: 6,
  },
  appearance: {
    theme: 'light',
    fontSize: 'medium',
    sidebarMode: 'expanded',
  },
};

export function loadUserSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_USER_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      notifications: { ...DEFAULT_USER_SETTINGS.notifications, ...(parsed.notifications || {}) },
      reading: { ...DEFAULT_USER_SETTINGS.reading, ...(parsed.reading || {}) },
      aiAssistant: { ...DEFAULT_USER_SETTINGS.aiAssistant, ...(parsed.aiAssistant || {}) },
      appearance: { ...DEFAULT_USER_SETTINGS.appearance, ...(parsed.appearance || {}) },
    };
  } catch {
    return DEFAULT_USER_SETTINGS;
  }
}

export function applyAppearanceSettings(appearance) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const theme = appearance?.theme === 'dark' ? 'dark' : 'light';
  const fontSize = appearance?.fontSize || 'medium';

  if (theme === 'dark') {
    root.setAttribute('data-theme', 'dark');
  } else {
    root.removeAttribute('data-theme');
  }

  const pxMap = {
    small: '15px',
    medium: '16px',
    large: '17px',
  };
  root.style.fontSize = pxMap[fontSize] || '16px';
}

export function saveUserSettings(nextSettings) {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(nextSettings));
  } catch {
    // ignore storage errors
  }
  applyAppearanceSettings(nextSettings.appearance);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sbs-settings-updated', { detail: nextSettings }));
  }
}
