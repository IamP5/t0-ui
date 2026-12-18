import { Component, inject, input } from '@angular/core';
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
import { SidebarMenu, SidebarMenuItem, SidebarProvider, sidebarMenuButtonVariants } from '@/components/ui/sidebar/sidebar';
import { PopupLazy } from '@/lib/popup';
import { cn } from '@/lib/utils';
import { TablerIcon } from './icons';

export interface NavUserData {
  name: string;
  email: string;
  avatar: string;
}

@Component({
  selector: 't0-nav-user',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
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
    TablerIcon,
  ],
  host: { class: 'contents' },
  template: `
    <ul t0SidebarMenu>
      <li t0SidebarMenuItem>
        <ng-container t0Menu presentation="auto">
          <!-- A menu trigger cannot also be a menu button, so it takes the look as classes. -->
          <button t0MenuTrigger data-sidebar="menu-button" data-size="lg" [class]="menuButton">
            <span t0Avatar class="h-8 w-8 rounded-lg grayscale">
              <img t0AvatarImage [src]="user().avatar" [alt]="user().name" />
              <span t0AvatarFallback class="rounded-lg">CN</span>
            </span>
            <div class="grid flex-1 text-left text-sm leading-tight">
              <span class="truncate font-medium">{{ user().name }}</span>
              <span class="truncate text-xs text-muted-foreground">{{ user().email }}</span>
            </div>
            <svg tablerIcon="dots-vertical" class="ml-auto size-4" />
          </button>
          <div
            t0MenuContent
            class="w-(--anchor-width) min-w-56 rounded-lg"
            align="end"
            [side]="sidebar.state().isMobile ? 'bottom' : 'right'"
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
                      <span class="truncate text-xs text-muted-foreground">{{ user().email }}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuGroup>
                <div t0MenuItem value="account">
                  <svg tablerIcon="user-circle" />
                  Account
                </div>
                <div t0MenuItem value="billing">
                  <svg tablerIcon="credit-card" />
                  Billing
                </div>
                <div t0MenuItem value="notifications">
                  <svg tablerIcon="notification" />
                  Notifications
                </div>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuItem value="log-out">
                <svg tablerIcon="logout" />
                Log out
              </div>
            </ng-container>
          </div>
        </ng-container>
      </li>
    </ul>
  `,
})
export class NavUser {
  readonly user = input.required<NavUserData>();

  protected readonly sidebar = inject(SidebarProvider);
  protected readonly menuButton = cn(
    sidebarMenuButtonVariants({ size: 'lg' }),
    'data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground',
  );
}
