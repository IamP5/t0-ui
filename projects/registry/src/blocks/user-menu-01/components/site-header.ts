import { Component, input, output } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { ThemeSwitch } from '@/components/ui/theme-switch/theme-switch';
import { injectPageTheme } from './page-theme';
import { UserMenu, type User, type UserStatus } from './user-menu';

@Component({
  selector: 't0-site-header',
  imports: [ButtonPrimitive, ThemeSwitch, UserMenu],
  host: { class: 'block border-b bg-background' },
  template: `
    <header class="flex h-14 items-center gap-2 px-4">
      <a uiButton href="#" class="font-heading font-semibold">Acme Inc</a>
      <div class="ms-auto flex items-center gap-2">
        <button t0ThemeSwitch variant="ghost" [mode]="theme.mode()" (modeChange)="theme.set($event)"></button>
        <t0-user-menu [user]="user()" [status]="status()" (statusChange)="statusChange.emit($event)" />
      </div>
    </header>
  `,
})
export class SiteHeader {
  readonly user = input.required<User>();
  readonly status = input<UserStatus>('available');
  readonly statusChange = output<UserStatus>();

  protected readonly theme = injectPageTheme();
}
