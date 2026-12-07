import { Component } from '@angular/core';
import { useShortcutHint } from '@ui-sdk/angular/shortcuts';
import { Button } from '@/components/ui/button/button';
import { THEME_SHORTCUT, toggleColorScheme } from '../shell/color-scheme';
import { CHROME_BUTTON } from './config';
import { SiteIcon, tablerContrast } from './icons';

@Component({
  selector: 'site-mode-switcher',
  imports: [Button, SiteIcon],
  host: { class: 'contents' },
  template: `
    <button
      t0Button
      variant="ghost"
      size="icon"
      [class]="['group/toggle extend-touch-target size-8', chrome]"
      [attr.aria-keyshortcuts]="hint.ariaKeyshortcuts()"
      (action)="toggle()"
    >
      <svg [siteIcon]="icon" width="24" height="24" class="size-4.5" />
      <span class="sr-only">Toggle theme</span>
    </button>
  `,
})
export class ModeSwitcher {
  protected readonly icon = tablerContrast;
  protected readonly chrome = CHROME_BUTTON;
  protected readonly hint = useShortcutHint(THEME_SHORTCUT);
  protected readonly toggle = toggleColorScheme;
}
