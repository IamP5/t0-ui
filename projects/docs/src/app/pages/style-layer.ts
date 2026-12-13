import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, resource, type Signal } from '@angular/core';
import { lazy } from '../shell/lazy';

/** One <style> per document and style, however many elements draw in the style. */
const shown = new WeakMap<Document, Map<string, { readonly element: HTMLStyleElement; count: number }>>();

/**
 * Puts the stylesheet of a style into the document while the caller lives and `wanted` holds,
 * and takes it out with the last caller. `scope` is the class its rules are written under, and
 * `read` gives the rules as text: the build's text loader makes the stylesheet a chunk of its own,
 * so it is in neither stylesheet of the app and loads with the first element that draws in the
 * style. scripts/style-layer.ts writes the one of new-york-v4, and scripts/create-preview.ts
 * compiles the one of rhea from the registry's style file (style-rhea.ts).
 *
 * Returns whether the rules are still loading. The caller hides what it draws until they are in,
 * so it never shows without them first. If they do not load, it shows without them: `lazy()` has
 * reloaded the tab once by then. Call it where `inject()` works.
 */
export function styleLayer(scope: string, read: () => Promise<string>, wanted: () => boolean = () => true): Signal<boolean> {
  const document = inject(DOCUMENT);
  let left = false;
  let entered = false;

  const enter = (css: string) => {
    if (entered) return;
    entered = true;
    const styles = shown.get(document) ?? new Map<string, { readonly element: HTMLStyleElement; count: number }>();
    shown.set(document, styles);
    const entry = styles.get(scope);
    if (entry) {
      entry.count++;
      return;
    }
    const element = document.createElement('style');
    element.setAttribute('data-style', scope);
    element.textContent = css;
    // After the app's stylesheet, which index.html links in <body>: a rule of new-york-v4 that undoes a nova class weighs what the class weighs and wins by coming later.
    document.body.appendChild(element);
    styles.set(scope, { element, count: 1 });
  };
  const leave = () => {
    const entry = shown.get(document)?.get(scope);
    if (!entered || !entry) return;
    entered = false;
    if (--entry.count === 0) {
      entry.element.remove();
      shown.get(document)!.delete(scope);
    }
  };

  const ready = resource({
    params: wanted,
    loader: async ({ params: on }) => {
      if (!on) {
        leave();
        return false;
      }
      const css = await lazy(read);
      if (!left && wanted()) enter(css);
      return true;
    },
  });
  inject(DestroyRef).onDestroy(() => {
    left = true;
    leave();
  });
  return ready.isLoading;
}
