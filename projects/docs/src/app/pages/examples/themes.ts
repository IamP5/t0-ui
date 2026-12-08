// Upstream's lib/themes.ts: its legacy base colors without slate, stone, gray and zinc, by name.
export const THEMES = [
  { name: 'blue', label: 'Blue' },
  { name: 'green', label: 'Green' },
  { name: 'neutral', label: 'Neutral' },
  { name: 'orange', label: 'Orange' },
  { name: 'red', label: 'Red' },
  { name: 'rose', label: 'Rose' },
  { name: 'violet', label: 'Violet' },
  { name: 'yellow', label: 'Yellow' },
] as const;

export type ThemeName = (typeof THEMES)[number]['name'];

/** `default` is the site's own tokens, which the selector shows as Neutral, as upstream's does. */
export type ActiveTheme = ThemeName | 'default';

export const themeClass = (theme: ActiveTheme) => `theme-${theme}`;
