import { Component, DestroyRef, effect, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Router, RouterOutlet } from '@angular/router';
import { Preferences, usePreference } from '@ui-sdk/angular/preferences';
import { useShortcut } from '@ui-sdk/angular/shortcuts';
import { Button } from '@/components/ui/button/button';
import {
  META_THEME_COLORS,
  THEME_SHORTCUT,
  colorScheme,
  mirrorDarkClass,
  toggleColorScheme,
} from './shell/color-scheme';
import { keepFragmentLinksOnPage } from './shell/in-page-links';
import { lazyFailed, tab } from './shell/lazy';

@Component({
  imports: [Button, Preferences, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly colorScheme = colorScheme;
  protected readonly lazyFailed = lazyFailed;
  protected readonly tab = tab;
  readonly #scheme = usePreference(colorScheme);

  constructor() {
    tab.router = inject(Router);
    inject(DestroyRef).onDestroy(mirrorDarkClass());
    inject(DestroyRef).onDestroy(keepFragmentLinksOnPage());
    useShortcut(THEME_SHORTCUT, toggleColorScheme, { description: 'Toggle theme' });
    const meta = inject(Meta);
    effect(() => {
      const content = META_THEME_COLORS[this.#scheme().resolved === 'dark' ? 'dark' : 'light'];
      meta.updateTag({ name: 'theme-color', content });
    });
  }
}
