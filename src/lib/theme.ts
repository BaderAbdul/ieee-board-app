export type Theme = 'light' | 'dark';
export const THEME_STORAGE_KEY = 'ieee-board-theme';

// Runs before the first paint, including on statically exported pages.
export const themeBootstrap = `(() => {
  let preference;
  try { preference = localStorage.getItem('ieee-board-theme'); } catch {}
  const dark = preference === 'dark' || (preference !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
})();`;

let sessionPreference: Theme | null = null;
export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;
  window.dispatchEvent(new Event('appearance-change'));
}
export function setTheme(theme: Theme) {
  sessionPreference = theme;
  try { localStorage.setItem(THEME_STORAGE_KEY, theme); } catch { /* Session switching still works when storage is blocked. */ }
  applyTheme(theme);
}
export function syncTheme(resetSession = false) {
  if (resetSession) sessionPreference = null;
  let preference: string | null = sessionPreference;
  if (!preference) {
    try { preference = localStorage.getItem(THEME_STORAGE_KEY); } catch { /* Use device appearance. */ }
  }
  applyTheme(preference === 'dark' || (preference !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light');
}
