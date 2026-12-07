import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Button } from '@/components/ui/button/button';
import { CHROME_BUTTON, siteConfig } from './config';

@Component({
  selector: 'nav[siteMainNav]',
  imports: [Button, RouterLink, RouterLinkActive],
  host: { class: 'items-center gap-0', 'aria-label': 'Main' },
  template: `
    @for (item of items; track item.href) {
      <a
        t0Button
        variant="ghost"
        [routerLink]="item.href"
        routerLinkActive
        #link="routerLinkActive"
        [routerLinkActiveOptions]="{ exact: true }"
        ariaCurrentWhenActive="page"
        [attr.data-active]="link.isActive"
        [class]="['relative items-center px-2.5', chrome]"
        >{{ item.label }}</a
      >
    }
  `,
})
export class MainNav {
  protected readonly items = siteConfig.navItems;
  protected readonly chrome = CHROME_BUTTON;
}
