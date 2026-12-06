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
