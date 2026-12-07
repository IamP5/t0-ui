import { createColorScheme, createLocalStorage } from '@ui-sdk/core';

/** Keep in step with the inline script in `index.html`, which applies the choice before first paint. */
export const COLOR_SCHEME_KEY = 't0-color-scheme';

export const colorScheme = createColorScheme({
  storage: createLocalStorage(COLOR_SCHEME_KEY),
  global: true,
});

/** The theme switches on `.dark`, so mirror the resolved scheme onto `<html>`. Returns the cleanup. */
export function mirrorDarkClass(root: HTMLElement = document.documentElement): () => void {
  const apply = ({ resolved }: { resolved: string }) => {
    if (resolved === 'unknown') return;
    root.classList.toggle('dark', resolved === 'dark');
  };
  apply(colorScheme.get());
  return colorScheme.subscribe(apply);
}

// Upstream toggles on d and on D.
export const THEME_SHORTCUT = 'd shift+d';

/** The browser chrome color for each scheme, written to `<meta name="theme-color">`. */
export const META_THEME_COLORS = { light: '#ffffff', dark: '#0a0a0a' } as const;

export function toggleColorScheme(): void {
  colorScheme.set(colorScheme.get().resolved === 'dark' ? 'light' : 'dark');
}
