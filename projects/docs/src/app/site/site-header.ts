import { NgTemplateOutlet } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@/components/ui/button/button';
import { Separator } from '@/components/ui/separator/separator';
import { CommandMenu } from './command-menu/command-menu';
import { GitHubLink } from './github-link';
import { HeaderActions } from './header-actions';
import { SiteIcon, tablerPlus } from './icons';
import { MainNav } from './main-nav';
import { MobileNav } from './mobile-nav/mobile-nav';
import { ModeSwitcher } from './mode-switcher';

@Component({
  selector: 'header[siteHeader]',
  imports: [
    Button,
    CommandMenu,
    GitHubLink,
    MainNav,
    MobileNav,
    ModeSwitcher,
    NgTemplateOutlet,
    RouterLink,
    Separator,
    SiteIcon,
  ],
  host: { class: 'sticky top-0 z-50 w-full bg-background' },
  template: `
    <div class="container-wrapper px-6 group-has-data-[slot=designer]/layout:max-w-none 3xl:fixed:px-0">
      <div
        class="flex h-(--header-height) items-center **:data-[slot=separator]:h-4! group-has-data-[slot=designer]/layout:fixed:max-w-none 3xl:fixed:container"
      >
        <site-mobile-nav class="flex lg:hidden" />
        <nav siteMainNav class="hidden lg:flex"></nav>
        <div class="ml-auto flex items-center gap-2 md:flex-1 md:justify-end">
          <div class="hidden w-full flex-1 md:flex md:w-auto md:flex-none">
            <site-command-menu />
          </div>
          <div t0Separator orientation="vertical" [class]="['ml-2 hidden lg:block', separator]"></div>
          <site-github-link />
          <div t0Separator orientation="vertical" [class]="separator"></div>
          <site-mode-switcher />
          <ng-container [ngTemplateOutlet]="actions.template()" />
          <div class="flex items-center gap-2 group-has-data-[slot=designer]/layout:hidden">
            <div t0Separator orientation="vertical" [class]="separator"></div>
            <a t0Button size="sm" routerLink="/create" class="h-[31px] rounded-lg">
              <svg [siteIcon]="plus" />
              New
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class SiteHeader {
  protected readonly actions = inject(HeaderActions);
  // Not lucide: one @lucide/angular import here added 106 kB to the initial bundle.
  protected readonly plus = tablerPlus;
  // The registry separator stretches to its row. Upstream's is centred at the height the row forces.
  protected readonly separator = 'data-[orientation=vertical]:self-center';
}
