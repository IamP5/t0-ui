import { Component, inject, input } from '@angular/core';
import { LucideArrowUpRight, LucideEllipsis, LucideLink, LucideStarOff, LucideTrash2 } from '@lucide/angular';
import {
  Menu,
  MenuContent,
  MenuHighlight,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  sidebarMenuActionClasses,
  sidebarMenuActionHoverClasses,
} from '@/components/ui/sidebar/sidebar';
import { PopupLazy } from '@/lib/popup';

export interface Favorite {
  name: string;
  url: string;
  emoji: string;
}

// Each row's action reads "More" on screen, as shadcn's does. Its name says which row it belongs
// to, so an agent can tell the ten apart.
@Component({
  selector: 't0-nav-favorites',
  imports: [
    LucideArrowUpRight,
    LucideEllipsis,
    LucideLink,
    LucideStarOff,
    LucideTrash2,
    Menu,
    MenuContent,
    MenuHighlight,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
  ],
  host: { class: 'contents' },
  template: `
    <div t0SidebarGroup class="group-data-[collapsible=icon]:hidden">
      <div t0SidebarGroupLabel>Favorites</div>
      <ul t0SidebarMenu>
        @for (item of favorites(); track item.name) {
          <li t0SidebarMenuItem>
            <a t0SidebarMenuButton [href]="item.url" [title]="item.name">
              <span>{{ item.emoji }}</span>
              <span>{{ item.name }}</span>
            </a>
            <ng-container t0Menu presentation="auto">
              <button
                t0MenuTrigger
                data-sidebar="menu-action"
                [class]="action"
                [attr.aria-label]="'More: ' + item.name"
              >
                <svg lucideEllipsis />
                <span class="sr-only">More</span>
              </button>
              <div
                t0MenuContent
                class="w-56 rounded-lg"
                [side]="sidebar.state().isMobile ? 'bottom' : 'right'"
                [align]="sidebar.state().isMobile ? 'end' : 'start'"
              >
                <ng-container *t0PopupLazy>
                  <span t0MenuHighlight></span>
                  <div t0MenuItem value="remove">
                    <svg lucideStarOff class="text-muted-foreground" />
                    <span>Remove from Favorites</span>
                  </div>
                  <div t0MenuSeparator></div>
                  <div t0MenuItem value="copy-link">
                    <svg lucideLink class="text-muted-foreground" />
                    <span>Copy Link</span>
                  </div>
                  <div t0MenuItem value="open">
                    <svg lucideArrowUpRight class="text-muted-foreground" />
                    <span>Open in New Tab</span>
                  </div>
                  <div t0MenuSeparator></div>
                  <div t0MenuItem value="delete">
                    <svg lucideTrash2 class="text-muted-foreground" />
                    <span>Delete</span>
                  </div>
                </ng-container>
              </div>
            </ng-container>
          </li>
        }
        <li t0SidebarMenuItem>
          <button t0SidebarMenuButton class="text-sidebar-foreground/70" aria-label="More favorites">
            <svg lucideEllipsis />
            <span>More</span>
          </button>
        </li>
      </ul>
    </div>
  `,
})
export class NavFavorites {
  readonly favorites = input.required<Favorite[]>();

  protected readonly sidebar = inject(SidebarProvider);
  protected readonly action = [sidebarMenuActionClasses, sidebarMenuActionHoverClasses];
}
