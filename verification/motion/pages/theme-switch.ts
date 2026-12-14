import { Component, DestroyRef, inject, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Preferences, usePreference } from '@ui-sdk/angular/preferences';
import { createColorScheme, createLocalStorage } from '@ui-sdk/core';
import { ThemeSwitch } from '@/components/ui/theme-switch/theme-switch';

// The recipe "Whole page" of the docs page, with the color scheme of the Dark mode page.
const colorScheme = createColorScheme({ storage: createLocalStorage('color-scheme'), global: true });

function mirrorDarkClass(root: HTMLElement = document.documentElement): () => void {
  const apply = ({ resolved }: { resolved: 'light' | 'dark' | 'unknown' }) => {
    if (resolved !== 'unknown') root.classList.toggle('dark', resolved === 'dark');
  };
  apply(colorScheme.get());
  return colorScheme.subscribe(apply);
}

@Component({
  selector: 'app-mode-toggle',
  imports: [ThemeSwitch],
  template: `
    <button
      id="switch"
      t0ThemeSwitch
      [mode]="scheme().resolved === 'dark' ? 'dark' : 'light'"
      (modeChange)="colorScheme.set($event)"
    ></button>
  `,
})
export class ModeToggle {
  protected readonly colorScheme = colorScheme;
  protected readonly scheme = usePreference(colorScheme);
}

@Component({
  selector: 'app-root',
  imports: [ModeToggle, Preferences],
  template: `
    <div uiPreferences [preferences]="[colorScheme]"></div>
    <div class="flex h-screen justify-end p-10"><app-mode-toggle /></div>
  `,
})
export class App {
  protected readonly colorScheme = colorScheme;

  constructor() {
    inject(DestroyRef).onDestroy(mirrorDarkClass());
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
