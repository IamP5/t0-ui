import { Component, DestroyRef, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Preferences, usePreference } from '@ui-sdk/angular/preferences';
import { colorScheme, mirrorDarkClass } from './shell/color-scheme';
import { MotionSettings } from './shell/motion-settings';
import { DocsSegmented, type SegmentedOption } from './ui/segmented';

export const NAV = [
  { path: '/create', label: 'Create' },
  { path: '/motion', label: 'Motion' },
  { path: '/typeset', label: 'Typeset' },
  { path: '/components', label: 'Components' },
] as const;

const SCHEMES: readonly SegmentedOption[] = [
  {
    value: 'light',
    label: 'Light',
    icon: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M4.93 4.93l1.41 1.41 M17.66 17.66l1.41 1.41 M2 12h2 M20 12h2 M6.34 17.66l-1.41 1.41 M19.07 4.93l-1.41 1.41',
  },
  { value: 'dark', label: 'Dark', icon: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z' },
  {
    value: 'system',
    label: 'System',
    icon: 'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M8 21h8 M12 17v4',
  },
];

@Component({
  imports: [DocsSegmented, Preferences, RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly nav = NAV;
  protected readonly schemes = SCHEMES;
  protected readonly colorScheme = colorScheme;
  protected readonly scheme = usePreference(colorScheme);
  protected readonly motion = inject(MotionSettings);

  constructor() {
    inject(DestroyRef).onDestroy(mirrorDarkClass());
  }

  protected setScheme(value: string): void {
    if (value === 'light' || value === 'dark' || value === 'system') colorScheme.set(value);
  }
}
