import { Component, type ComponentRef, DestroyRef, ViewContainerRef, effect, inject, signal, viewChild } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Router, RouterOutlet } from '@angular/router';
import { Preferences, usePreference } from '@ui-sdk/angular/preferences';
import { useShortcut } from '@ui-sdk/angular/shortcuts';
import { Button } from '@/components/ui/button/button';
import type { Toaster } from '@/components/ui/toast/toast';
import {
  META_THEME_COLORS,
  THEME_SHORTCUT,
  colorScheme,
  mirrorDarkClass,
  toggleColorScheme,
} from './shell/color-scheme';
import { keepFragmentLinksOnPage } from './shell/in-page-links';
import { lazy, tab, whenIdle } from './shell/lazy';

@Component({
  imports: [Button, Preferences, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly colorScheme = colorScheme;
  protected readonly tab = tab;
  readonly #scheme = usePreference(colorScheme);
  private readonly toasterOutlet = viewChild.required('toaster', { read: ViewContainerRef });
  readonly #toaster = signal<ComponentRef<Toaster> | undefined>(undefined);

  constructor() {
    tab.router = inject(Router);
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(mirrorDarkClass());
    destroyRef.onDestroy(keepFragmentLinksOnPage());
    useShortcut(THEME_SHORTCUT, toggleColorScheme, { description: 'Toggle theme' });
    const meta = inject(Meta);
    effect(() => {
      const content = META_THEME_COLORS[this.#scheme().resolved === 'dark' ? 'dark' : 'light'];
      meta.updateTag({ name: 'theme-color', content });
    });
    // The one toaster of the site, as upstream's root layout mounts one <Toaster />, so a page only calls toast().
    // An empty region draws nothing, so it loads when the browser is idle and stays out of the initial script.
    whenIdle(() =>
      lazy(() => import('@/components/ui/toast/toast')).then(({ Toaster }) => {
        if (!destroyRef.destroyed) this.#toaster.set(this.toasterOutlet().createComponent(Toaster));
      }),
    );
    // Toasts sit above the "Loading failed" bar, not on its Reload button.
    effect(() => this.#toaster()?.setInput('class', tab.failed() ? 'bottom-20' : ''));
  }
}
