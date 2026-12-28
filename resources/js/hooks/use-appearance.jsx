import { useEffect, useState, useSyncExternalStore } from 'react';










const listeners = new Set();
let currentAppearance = 'system';

const prefersDark = () => {
  if (typeof window === 'undefined') {
    return false;
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

const setCookie = (name, value, days = 365) => {
  if (typeof document === 'undefined') {
    return;
  }

  const maxAge = days * 24 * 60 * 60;
  document.cookie = `${name}=${value};path=/;max-age=${maxAge};SameSite=Lax`;
};

const getStoredAppearance = () => {
  if (typeof window === 'undefined') {
    return 'system';
  }

  return localStorage.getItem('appearance') || 'system';
};

const isDarkMode = (appearance, resolveSystem = true) => {
  if (appearance === 'dark') {
    return true;
  }

  if (appearance === 'light') {
    return false;
  }

  if (resolveSystem && prefersDark()) {
    return true;
  }

  return false;
};

const applyTheme = (appearance, resolveSystem = true) => {
  if (typeof document === 'undefined') {
    return;
  }

  const isDark = isDarkMode(appearance, resolveSystem);

  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
};

const subscribe = (callback) => {
  listeners.add(callback);

  return () => listeners.delete(callback);
};

const notify = () => listeners.forEach((listener) => listener());

const mediaQuery = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.matchMedia('(prefers-color-scheme: dark)');
};

const handleSystemThemeChange = () => applyTheme(currentAppearance);

export function initializeTheme() {
  if (typeof window === 'undefined') {
    return;
  }

  if (!localStorage.getItem('appearance')) {
    localStorage.setItem('appearance', 'system');
    setCookie('appearance', 'system');
  }

  currentAppearance = getStoredAppearance();
  applyTheme(currentAppearance);
  notify();

  // Set up system theme change listener
  mediaQuery()?.addEventListener('change', handleSystemThemeChange);
}

export function useAppearance() {
  const appearance = useSyncExternalStore(
    subscribe,
    () => currentAppearance,
    () => 'system'
  );

  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const resolvedAppearance = isDarkMode(appearance, isHydrated)
    ? 'dark'
    : 'light';

  const updateAppearance = (mode) => {
    currentAppearance = mode;

    // Store in localStorage for client-side persistence...
    localStorage.setItem('appearance', mode);

    // Store in cookie for SSR...
    setCookie('appearance', mode);

    applyTheme(mode);
    notify();
  };

  return { appearance, resolvedAppearance, updateAppearance };
}
