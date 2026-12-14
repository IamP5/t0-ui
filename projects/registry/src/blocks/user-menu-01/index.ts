import { Component, signal } from '@angular/core';
import { SiteHeader } from './components/site-header';
import type { User, UserStatus } from './components/user-menu';

// This is sample data.
const user: User = { name: 'Olivia Martin', email: 'olivia.martin@example.com', plan: 'Pro' };

@Component({
  selector: 't0-user-menu-01',
  imports: [SiteHeader],
  host: { class: 'flex min-h-svh w-full flex-col' },
  template: `
    <t0-site-header [user]="user" [(status)]="status" />
    <div class="flex flex-1 flex-col gap-4 p-4">
      <div class="grid auto-rows-min gap-4 md:grid-cols-3">
        <div class="aspect-video rounded-xl bg-muted/50"></div>
        <div class="aspect-video rounded-xl bg-muted/50"></div>
        <div class="aspect-video rounded-xl bg-muted/50"></div>
      </div>
      <div class="min-h-40 flex-1 rounded-xl bg-muted/50"></div>
    </div>
  `,
})
export class UserMenu01 {
  protected readonly user = user;
  protected readonly status = signal<UserStatus>('available');
}
