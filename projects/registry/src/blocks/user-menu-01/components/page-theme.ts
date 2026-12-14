import { DOCUMENT } from '@angular/common';
import { DestroyRef, afterNextRender, inject, signal, type Signal } from '@angular/core';
import type { ThemeMode } from '@/components/ui/theme-switch/theme-switch';

/**
 * The theme of the page, which is the `dark` class of `<html>`. Other code can set that class too, so
 * the signal follows it. Nothing here keeps the choice for the next visit: `createColorScheme` of
 * `@ui-sdk/core` does, and the page Dark mode of the docs shows how.
 */
export function injectPageTheme(): { readonly mode: Signal<ThemeMode>; set(mode: ThemeMode): void } {
  const root = inject(DOCUMENT).documentElement;
  const read = (): ThemeMode => (root.classList.contains('dark') ? 'dark' : 'light');
  const mode = signal(read());

  const destroyRef = inject(DestroyRef);
  afterNextRender(() => {
    const observer = new MutationObserver(() => mode.set(read()));
    observer.observe(root, { attributeFilter: ['class'] });
    // The app may have set the class after this was made, in an effect of its root component.
    mode.set(read());
    destroyRef.onDestroy(() => observer.disconnect());
  });

  return {
    mode: mode.asReadonly(),
    set: (next) => {
      root.classList.toggle('dark', next === 'dark');
      mode.set(next);
    },
  };
}
