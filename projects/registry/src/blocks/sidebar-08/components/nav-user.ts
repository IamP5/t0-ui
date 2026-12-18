import { Component, inject, input } from '@angular/core';
import {
  LucideBadgeCheck,
  LucideBell,
  LucideChevronsUpDown,
  LucideCreditCard,
  LucideLogOut,
  LucideSparkles,
} from '@lucide/angular';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuHighlight,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarProvider,
  sidebarMenuButtonVariants,
} from '@/components/ui/sidebar/sidebar';
import { PopupLazy } from '@/lib/popup';

export interface User {
  readonly name: string;
  readonly email: string;
  readonly avatar: string;
}

// One element holds one ui-sdk part, so the menu button is the menu's trigger, with the look of a
// menu button.
@Component({
  selector: 't0-nav-user',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
    LucideBadgeCheck,
    LucideBell,
    LucideChevronsUpDown,
    LucideCreditCard,
    LucideLogOut,
    LucideSparkles,
    Menu,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuHighlight,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    SidebarMenu,
    SidebarMenuItem,
  ],
  host: { class: 'contents' },
  template: `
    <ul t0SidebarMenu>
      <li t0SidebarMenuItem>
        <ng-container t0Menu presentation="auto">
          <button
            t0MenuTrigger
            data-sidebar="menu-button"
            data-size="lg"
            [class]="[
              menuButton({ size: 'lg' }),
              'data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground',
            ]"
          >
            <span t0Avatar class="h-8 w-8 rounded-lg">
              <img t0AvatarImage [src]="user().avatar" [alt]="user().name" />
              <span t0AvatarFallback class="rounded-lg">CN</span>
            </span>
            <div class="grid flex-1 text-left text-sm leading-tight">
              <span class="truncate font-medium">{{ user().name }}</span>
              <span class="truncate text-xs">{{ user().email }}</span>
            </div>
            <svg lucideChevronsUpDown class="ml-auto size-4" />
          </button>
          <div
            t0MenuContent
            class="min-w-56 rounded-lg"
            [side]="sidebar.state().isMobile ? 'bottom' : 'right'"
            align="end"
            [sideOffset]="4"
          >
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              <div t0MenuGroup>
                <div t0MenuGroupLabel class="p-0 font-normal">
                  <div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <span t0Avatar class="h-8 w-8 rounded-lg">
                      <img t0AvatarImage [src]="user().avatar" [alt]="user().name" />
                      <span t0AvatarFallback class="rounded-lg">CN</span>
                    </span>
                    <div class="grid flex-1 text-left text-sm leading-tight">
                      <span class="truncate font-medium">{{ user().name }}</span>
                      <span class="truncate text-xs">{{ user().email }}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuGroup>
                <div t0MenuItem value="upgrade"><svg lucideSparkles /> Upgrade to Pro</div>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuGroup>
                <div t0MenuItem value="account"><svg lucideBadgeCheck /> Account</div>
                <div t0MenuItem value="billing"><svg lucideCreditCard /> Billing</div>
                <div t0MenuItem value="notifications"><svg lucideBell /> Notifications</div>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuItem value="log-out"><svg lucideLogOut /> Log out</div>
            </ng-container>
          </div>
        </ng-container>
      </li>
    </ul>
  `,
})
export class NavUser {
  readonly user = input.required<User>();

  protected readonly sidebar = inject(SidebarProvider);
  protected readonly menuButton = sidebarMenuButtonVariants;
}
