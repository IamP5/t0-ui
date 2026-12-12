import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, inject, resource } from '@angular/core';
import { lazy } from '../shell/lazy';

/** The class the rules of `styles/style-new-york-v4.css` are written under, and the host's class below. */
export const STYLE_NEW_YORK_V4 = 'style-new-york-v4';

// The build's text loader gives the stylesheet as a string in a chunk of its own, so it is in
// neither stylesheet of the app and loads with the first page that draws in this style.
const readStyle = () =>
  // @ts-expect-error TypeScript has no type for a stylesheet. The text loader makes its default export a string.
  (import('../../styles/style-new-york-v4.css', { with: { loader: 'text' } }) as Promise<{ default: string }>).then((module) => module.default);

/** One <style> per document, however many wrappers are drawn in it. */
const shown = new WeakMap<Document, { readonly element: HTMLStyleElement; count: number }>();

// Draws what it holds in shadcn's new-york-v4 style. The registry components are nova, and
// ui.shadcn.com draws its blocks, charts and example apps in new-york-v4, so the pages that show
// those wrap them in this. A popup opens in the top layer and stays a child of the element that
// holds it, so the one class on the wrapper also reaches every menu, select and dialog inside.
// What it holds is in the document from the start, because a part such as a resizable panel
// measures itself when it is made. It stays hidden until the rules are in, so it never shows in
// nova first. If the rules do not load, it shows in nova: `lazy()` has reloaded the tab once by then.
@Component({
  selector: '[docsStyleNewYorkV4]',
  host: { class: 'style-new-york-v4', '[style.visibility]': 'ready.isLoading() ? "hidden" : null' },
  template: `<ng-content />`,
})
export class StyleNewYorkV4 {
  readonly #document = inject(DOCUMENT);

  protected readonly ready = resource({
    loader: async () => {
      const css = await lazy(readStyle);
      if (!this.#left) this.#enter(css);
      return true;
    },
  });

  #left = false;
  #entered = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.#left = true;
      const entry = shown.get(this.#document);
      if (!this.#entered || !entry) return;
      if (--entry.count === 0) {
        entry.element.remove();
        shown.delete(this.#document);
      }
    });
  }

  #enter(css: string): void {
    this.#entered = true;
    const entry = shown.get(this.#document);
    if (entry) {
      entry.count++;
      return;
    }
    const element = this.#document.createElement('style');
    element.setAttribute('data-style', STYLE_NEW_YORK_V4);
    element.textContent = css;
    // After the app's stylesheet, which index.html links in <body>: a rule that undoes a nova class weighs what the class weighs and wins by coming later.
    this.#document.body.appendChild(element);
    shown.set(this.#document, { element, count: 1 });
  }
}
