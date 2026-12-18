import { DOCUMENT } from '@angular/common';
import { DestroyRef, computed, inject, resource, signal, type Signal } from '@angular/core';
import type { Style } from '@t0/theme';
import { lazy } from '../shell/lazy';

type Sheet = Promise<{ default: string }>;

// One import per style, so the build writes each stylesheet as a chunk of its own, as text: it is
// in neither stylesheet of the app and loads when its style is chosen. `pnpm gen` compiles them
// from projects/registry/src/styles: see scripts/create-preview.ts.
export const SHEETS: Readonly<Record<Style, () => Sheet>> = {
  // @ts-expect-error TypeScript has no type for a stylesheet. The text loader makes its default export a string.
  t0: () => import('./generated/styles/style-t0.css', { with: { loader: 'text' } }) as Sheet,
  // @ts-expect-error As above.
  vega: () => import('./generated/styles/style-vega.css', { with: { loader: 'text' } }) as Sheet,
  // @ts-expect-error As above.
  nova: () => import('./generated/styles/style-nova.css', { with: { loader: 'text' } }) as Sheet,
  // @ts-expect-error As above.
  maia: () => import('./generated/styles/style-maia.css', { with: { loader: 'text' } }) as Sheet,
  // @ts-expect-error As above.
  lyra: () => import('./generated/styles/style-lyra.css', { with: { loader: 'text' } }) as Sheet,
  // @ts-expect-error As above.
  mira: () => import('./generated/styles/style-mira.css', { with: { loader: 'text' } }) as Sheet,
  // @ts-expect-error As above.
  luma: () => import('./generated/styles/style-luma.css', { with: { loader: 'text' } }) as Sheet,
  // @ts-expect-error As above.
  rhea: () => import('./generated/styles/style-rhea.css', { with: { loader: 'text' } }) as Sheet,
  // @ts-expect-error As above.
  sera: () => import('./generated/styles/style-sera.css', { with: { loader: 'text' } }) as Sheet,
};

/** The class a stylesheet's rules are written under, as shadcn's style files write it. */
export const styleClass = (style: Style) => `style-${style}`;

export interface PreviewStyle {
  /** The class of the style whose rules are in the document, or null before the first is. */
  readonly scope: Signal<string | null>;
  /** The style that did not load, after `lazy()` has reloaded the tab once for it. */
  readonly failed: Signal<Style | null>;
}

/**
 * Puts the stylesheet of the chosen style into the document, and takes every one it put there out
 * with the caller. The preview keeps the style it has until the next one is in, so it never draws
 * components with no style. A stylesheet that does not load is a file of a build the server no
 * longer holds: `lazy()` reloads the tab once, and `failed` names the style when it is still
 * missing. Call it where `inject()` works. `sheets` is for a spec.
 */
export function previewStyle(chosen: () => Style, sheets: Readonly<Record<Style, () => Sheet>> = SHEETS): PreviewStyle {
  const document = inject(DOCUMENT);
  const added = new Map<Style, HTMLStyleElement>();
  const shown = signal<Style | null>(null);
  let left = false;

  const loaded = resource({
    params: chosen,
    loader: async ({ params: style }) => {
      if (!added.has(style)) {
        const { default: css } = await lazy(sheets[style]);
        if (left) return style;
        const element = document.createElement('style');
        element.setAttribute('data-preview-style', style);
        element.textContent = css;
        // After the app's stylesheet, which index.html links in <body>, so of two rules of `@layer base` that weigh the same the style's wins.
        document.body.appendChild(element);
        added.set(style, element);
      }
      if (chosen() === style) shown.set(style);
      return style;
    },
  });
  inject(DestroyRef).onDestroy(() => {
    left = true;
    for (const element of added.values()) element.remove();
    added.clear();
  });

  return {
    scope: computed(() => {
      const style = shown();
      return style && styleClass(style);
    }),
    failed: computed(() => (loaded.error() ? chosen() : null)),
  };
}
