import { useCallback, useState } from 'react';

export interface UserPreferences {
  readonly showBlockCheckboxes: boolean;
}

const STORAGE_KEY = 'rumbo:preferences:v1';

const DEFAULT_PREFERENCES: UserPreferences = {
  showBlockCheckboxes: true,
};

function readStoredPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      showBlockCheckboxes:
        typeof parsed.showBlockCheckboxes === 'boolean'
          ? parsed.showBlockCheckboxes
          : DEFAULT_PREFERENCES.showBlockCheckboxes,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function useUserPreferences() {
  const [preferences, setPreferences] = useState<UserPreferences>(readStoredPreferences);

  const persist = useCallback((next: UserPreferences) => {
    setPreferences(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, []);

  const setShowBlockCheckboxes = useCallback(
    (value: boolean) => {
      persist({ ...preferences, showBlockCheckboxes: value });
    },
    [preferences, persist],
  );

  const toggleShowBlockCheckboxes = useCallback(() => {
    persist({
      ...preferences,
      showBlockCheckboxes: !preferences.showBlockCheckboxes,
    });
  }, [preferences, persist]);

  return {
    preferences,
    setShowBlockCheckboxes,
    toggleShowBlockCheckboxes,
  };
}
