import { Component, input } from '@angular/core';
import { Card } from '../../../create/generated/ui/card/card';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from '../../../create/generated/ui/sidebar/sidebar';
import { LandingIcon, type LandingIconName } from './icons';

type Items = readonly { readonly title: string; readonly icon: LandingIconName; readonly active?: boolean }[];

const OVERVIEW: Items = [
  { title: 'Analytics', icon: 'analytics-01', active: true },
  { title: 'Transactions', icon: 'arrow-data-transfer-horizontal' },
  { title: 'Investments', icon: 'analytics-up' },
  { title: 'Accounts', icon: 'bank' },
  { title: 'Spending', icon: 'pie-chart' },
];
const PLANNING: Items = [
  { title: 'Documents', icon: 'file-02' },
  { title: 'Budget', icon: 'wallet-01' },
  { title: 'Reports', icon: 'chart-bar-line' },
  { title: 'Goals', icon: 'target-02' },
  { title: 'Calendar', icon: 'calendar-03' },
];
const SUPPORT: Items = [
  { title: 'Help Center', icon: 'help-circle' },
  { title: 'Docs', icon: 'book-open-02' },
  { title: 'Contact Us', icon: 'message-01' },
  { title: 'Status', icon: 'activity' },
  { title: 'Community', icon: 'globe-02' },
];
const ACCOUNT: Items = [
  { title: 'Profile', icon: 'user' },
  { title: 'Billing', icon: 'credit-card', active: true },
  { title: 'Notifications', icon: 'notification-03' },
  { title: 'Security', icon: 'shield' },
  { title: 'Appearance', icon: 'paint-board' },
];

/** Upstream's SidebarSection: what one card of the four holds. Its element is the card. */
@Component({
  selector: '[docsLandingSidebarSection]',
  imports: [
    LandingIcon,
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
  ],
  template: `
    <div t0SidebarProvider class="min-h-0">
      <div t0Sidebar collapsible="none" class="w-full bg-transparent" [attr.aria-label]="label()">
        <div t0SidebarContent class="gap-0 overflow-hidden">
          <div t0SidebarGroup>
            <div t0SidebarGroupLabel>{{ label() }}</div>
            <div t0SidebarGroupContent>
              <ul t0SidebarMenu class="gap-1">
                @for (item of items(); track item.title) {
                  <li t0SidebarMenuItem>
                    <button t0SidebarMenuButton [isActive]="!!item.active">
                      <svg [landingIcon]="item.icon" />
                      {{ item.title }}
                    </button>
                  </li>
                }
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class LandingSidebarSection {
  readonly label = input.required<string>();
  readonly items = input.required<Items>();
}

// Upstream's app/(app)/(root)/cards/sidebar-nav.tsx. The four cards are in source order, and from
// xl their classes put Planning and Support in the first row.
@Component({
  selector: 'docs-landing-sidebar-nav',
  imports: [Card, LandingSidebarSection],
  template: `
    <div class="grid w-full grid-cols-2 gap-4 xl:gap-6">
      <div
        t0Card
        docsLandingSidebarSection
        label="Overview"
        [items]="overview"
        class="w-full overflow-hidden rounded-3xl py-0 xl:col-start-1 xl:row-start-2"
      ></div>
      <div
        t0Card
        docsLandingSidebarSection
        label="Planning"
        [items]="planning"
        class="w-full overflow-hidden rounded-3xl py-0 xl:col-start-1 xl:row-start-1"
      ></div>
      <div
        t0Card
        docsLandingSidebarSection
        label="Support"
        [items]="support"
        class="flex w-full overflow-hidden rounded-3xl py-0 xl:col-start-2 xl:row-start-1"
      ></div>
      <div
        t0Card
        docsLandingSidebarSection
        label="Account"
        [items]="account"
        class="flex w-full overflow-hidden rounded-3xl py-0 xl:col-start-2 xl:row-start-2"
      ></div>
    </div>
  `,
})
export class LandingSidebarNav {
  protected readonly overview = OVERVIEW;
  protected readonly planning = PLANNING;
  protected readonly support = SUPPORT;
  protected readonly account = ACCOUNT;
}
