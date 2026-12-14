import { Component } from '@angular/core';
import { LucideChartLine, LucideDynamicIcon, LucideInbox, LucidePlug, LucideZap } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Button } from '@/components/ui/button/button';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu/navigation-menu';
import { ThemeSwitch } from '@/components/ui/theme-switch/theme-switch';
import { MobileNav, type NavItem } from './mobile-nav';
import { injectPageTheme } from './page-theme';

// This is sample data. An item with links opens a panel, and one with none is a link.
const navItems: readonly NavItem[] = [
  {
    title: 'Product',
    href: '#',
    links: [
      { title: 'Shared inbox', href: '#', description: 'Email, chat and calls in one list', icon: LucideInbox },
      { title: 'Automations', href: '#', description: 'Sort and answer what repeats', icon: LucideZap },
      { title: 'Reports', href: '#', description: 'See how long customers wait', icon: LucideChartLine },
      { title: 'Integrations', href: '#', description: 'Connect your shop and your CRM', icon: LucidePlug },
    ],
  },
  {
    title: 'Resources',
    href: '#',
    links: [
      { title: 'Documentation', href: '#', description: 'Set up Acme step by step' },
      { title: 'Guides', href: '#', description: 'How other teams run support' },
      { title: 'Changelog', href: '#', description: 'What we released, week by week' },
    ],
  },
  { title: 'Pricing', href: '#', links: [] },
  { title: 'Customers', href: '#', links: [] },
];

@Component({
  selector: 't0-site-header',
  imports: [
    Button,
    ButtonPrimitive,
    LucideDynamicIcon,
    MobileNav,
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
    ThemeSwitch,
  ],
  // The page around it sets --header-height, as index.ts does, so that what sticks below the header
  // knows its height. Without it the header is as high as there.
  host: { class: 'block h-(--header-height,4rem) border-b bg-background px-6' },
  template: `
    <header class="mx-auto flex h-full w-full max-w-5xl items-center gap-2 md:gap-4">
      <a uiButton href="#" class="font-heading font-semibold whitespace-nowrap">Acme Inc</a>
      <nav t0NavigationMenu align="start" aria-label="Main" class="hidden lg:flex">
        <ul t0NavigationMenuList>
          @for (item of items; track item.title) {
            <li t0NavigationMenuItem>
              @if (item.links.length) {
                <button t0NavigationMenuTrigger>{{ item.title }}</button>
                <div t0NavigationMenuContent>
                  <ul class="grid gap-1" [class]="item.links.length > 3 ? 'w-xl grid-cols-2' : 'w-72'">
                    @for (link of item.links; track link.title) {
                      <li>
                        <a t0NavigationMenuLink [href]="link.href" class="items-start gap-3">
                          @if (link.icon; as icon) {
                            <svg [lucideIcon]="icon" class="mt-0.5 text-muted-foreground" />
                          }
                          <span class="flex flex-col gap-1">
                            <span class="leading-tight font-medium">{{ link.title }}</span>
                            <span class="text-muted-foreground">{{ link.description }}</span>
                          </span>
                        </a>
                      </li>
                    }
                  </ul>
                </div>
              } @else {
                <a t0NavigationMenuLink [href]="item.href" [class]="triggerStyle">{{ item.title }}</a>
              }
            </li>
          }
        </ul>
      </nav>
      <div class="ms-auto flex items-center gap-2">
        <button t0ThemeSwitch variant="ghost" [mode]="theme.mode()" (modeChange)="theme.set($event)"></button>
        <a t0Button variant="ghost" href="#" class="hidden lg:inline-flex">Log in</a>
        <a t0Button href="#" class="hidden sm:inline-flex">Start for free</a>
        <t0-mobile-nav [items]="items" class="lg:hidden" />
      </div>
    </header>
  `,
})
export class SiteHeader {
  protected readonly items = navItems;
  protected readonly triggerStyle = navigationMenuTriggerStyle();
  protected readonly theme = injectPageTheme();
}
