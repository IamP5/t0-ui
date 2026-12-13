import { DOCUMENT } from '@angular/common';
import { DestroyRef, Directive, ElementRef, effect, inject, input } from '@angular/core';
import { MENU_TARGET_CLASS, isInvertedMenu, type CompiledTheme } from '@t0/theme';

/** The attribute of the style element that holds the tokens of an inverted menu. */
export const INVERTED_MENU_STYLE = 'data-preview-menu-color';

/**
 * The dark tokens of the theme for a menu of the preview that has the class `dark`. The docs app's
 * own `.dark` rule names the tokens of the site, and this one, which weighs more, names the
 * preset's.
 */
export function invertedMenuCss(compiled: CompiledTheme): string {
  const tokens = Object.entries(compiled.dark).map(([name, value]) => `--${name}:${value}`);
  return `[data-slot=theme-preview] .${MENU_TARGET_CLASS}.dark{color-scheme:dark;${tokens.join(';')}}`;
}

// Upstream's components/design-system-provider.tsx, the part that draws the menu color in its
// preview frame: every element with `cn-menu-target` has the class `dark` while the menu is
// inverted, and a MutationObserver keeps it so for a menu that is drawn later. A `dark:` utility
// inside the menu then holds, and the menu reads the dark tokens.
//
// The translucent half needs no script here. Upstream takes `cn-menu-translucent` off each menu
// while the menu is not translucent. The stylesheets of the preview hold the rule of that name
// only under `data-menu-color` of a translucent menu, which the preview surface carries: see
// TRANSLUCENT_GATE in scripts/create-preview.ts.
@Directive({ selector: '[docsMenuColor]' })
export class MenuColorSurface {
  readonly compiled = input.required<CompiledTheme>({ alias: 'docsMenuColor' });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const document = inject(DOCUMENT);
    const style = document.createElement('style');
    style.setAttribute(INVERTED_MENU_STYLE, '');
    document.head.appendChild(style);

    let inverted = false;
    const mark = () => {
      for (const menu of host.querySelectorAll(`.${MENU_TARGET_CLASS}`)) menu.classList.toggle('dark', inverted);
    };
    effect(() => {
      const compiled = this.compiled();
      inverted = isInvertedMenu(compiled.menuColor);
      style.textContent = invertedMenuCss(compiled);
      mark();
    });
    const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(mark);
    observer?.observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    inject(DestroyRef).onDestroy(() => {
      observer?.disconnect();
      style.remove();
    });
  }
}
