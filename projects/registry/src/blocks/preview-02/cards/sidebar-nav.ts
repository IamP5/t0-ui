import { Component } from '@angular/core';
import {
  LucideActivity,
  LucideArrowLeftRight,
  LucideBell,
  LucideBookOpen,
  LucideBuildingComplex,
  LucideChartPie,
  LucideCircleQuestionMark,
  LucideCreditCard,
  LucideDynamicIcon,
  type LucideIconInput,
  LucideFileChartColumnIncreasing,
  LucideFileText,
  LucideLayoutDashboard,
  LucideMessageSquare,
  LucidePaintbrush,
  LucideShield,
  LucideTarget,
  LucideTrendingUp,
  LucideUser,
  LucideWallet,
} from '@lucide/angular';
import { Card } from '@/components/ui/card/card';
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
  SidebarSeparator,
} from '@/components/ui/sidebar/sidebar';

// `name` is set where the title alone repeats a control of another card in the preview block.
interface NavItem {
  title: string;
  name?: string;
  icon: LucideIconInput;
  active: boolean;
}

const SIDEBARS: { name: string; groups: { label: string; items: NavItem[] }[] }[] = [
  {
    name: 'Finance navigation',
    groups: [
      {
        label: 'Overview',
        items: [
          { title: 'Dashboard', icon: LucideLayoutDashboard, active: true },
          { title: 'Transactions', name: 'Open Transactions', icon: LucideArrowLeftRight, active: false },
          { title: 'Investments', icon: LucideTrendingUp, active: false },
          { title: 'Accounts', icon: LucideBuildingComplex, active: false },
          { title: 'Spending', icon: LucideChartPie, active: false },
        ],
      },
      {
        label: 'Planning',
        items: [
          { title: 'Goals', name: 'Open Goals', icon: LucideTarget, active: false },
          { title: 'Budget', icon: LucideWallet, active: false },
          { title: 'Reports', icon: LucideFileChartColumnIncreasing, active: false },
          { title: 'Documents', icon: LucideFileText, active: false },
        ],
      },
    ],
  },
  {
    name: 'Settings navigation',
    groups: [
      {
        label: 'Account',
        items: [
          { title: 'Profile', icon: LucideUser, active: false },
          { title: 'Billing', name: 'Open Billing', icon: LucideCreditCard, active: true },
          { title: 'Notifications', name: 'Open Notifications', icon: LucideBell, active: false },
          { title: 'Security', name: 'Open Security', icon: LucideShield, active: false },
          { title: 'Appearance', icon: LucidePaintbrush, active: false },
        ],
      },
      {
        label: 'Support',
        items: [
          { title: 'Help Center', icon: LucideCircleQuestionMark, active: false },
          { title: 'Contact Us', icon: LucideMessageSquare, active: false },
          { title: 'Documentation', icon: LucideBookOpen, active: false },
          { title: 'Status', icon: LucideActivity, active: false },
        ],
      },
    ],
  },
];

@Component({
  selector: 't0-sidebar-nav',
  imports: [
    Card,
    LucideDynamicIcon,
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
    SidebarSeparator,
  ],
  template: `
    <div class="grid grid-cols-2 items-start gap-6">
      @for (sidebar of sidebars; track sidebar.name) {
        <div t0Card class="overflow-hidden py-0">
          <div t0SidebarProvider class="min-h-0">
            <div t0Sidebar collapsible="none" class="w-full bg-transparent" [attr.aria-label]="sidebar.name">
              <div t0SidebarContent class="gap-0">
                @for (group of sidebar.groups; track group.label) {
                  @if (!$first) {
                    <div t0SidebarSeparator class="w-auto!"></div>
                  }
                  <div t0SidebarGroup [class]="$first ? 'pb-1' : 'pt-1'">
                    <div t0SidebarGroupLabel>{{ group.label }}</div>
                    <div t0SidebarGroupContent>
                      <ul t0SidebarMenu>
                        @for (item of group.items; track item.title) {
                          <li t0SidebarMenuItem>
                            <button t0SidebarMenuButton [isActive]="item.active" [attr.aria-label]="item.name ?? null">
                              <svg [lucideIcon]="item.icon" />
                              {{ item.title }}
                            </button>
                          </li>
                        }
                      </ul>
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class SidebarNav {
  protected readonly sidebars = SIDEBARS;
}
