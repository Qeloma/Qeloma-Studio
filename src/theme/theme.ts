export type ThemeMode = 'system' | 'light' | 'dark';

export function getStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  const stored = localStorage.getItem('qs-theme') as ThemeMode | null;
  return stored || 'dark';
}

export function getResolvedTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'system') {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    return 'dark';
  }
  return mode;
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('qs-theme', mode);
  const resolved = getResolvedTheme(mode);
  document.documentElement.setAttribute('data-theme', resolved);
}

export function initTheme(): ThemeMode {
  const current = getStoredTheme();
  applyTheme(current);
  return current;
}
