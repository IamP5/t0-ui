import { Component, inject, input } from '@angular/core';
import { LucideEllipsis } from '@lucide/angular';
import {
  Menu,
  MenuContent,
  MenuHighlight,
  MenuItem,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarProvider,
  sidebarMenuButtonVariants,
} from '@/components/ui/sidebar/sidebar';
import { PopupLazy } from '@/lib/popup';

export interface NavMainItem {
  readonly title: string;
  readonly isActive?: boolean;
  readonly items?: readonly { readonly title: string }[];
}

// One element holds one ui-sdk part, so each menu button is its menu's trigger, with the look of a
// menu button.
@Component({
  selector: 't0-nav-main',
  imports: [
    LucideEllipsis,
    Menu,
    MenuContent,
    MenuHighlight,
    MenuItem,
    MenuTrigger,
    PopupLazy,
    SidebarGroup,
    SidebarMenu,
    SidebarMenuItem,
  ],
  host: { class: 'contents' },
  template: `
    <div t0SidebarGroup>
      <ul t0SidebarMenu>
        @for (item of items(); track item.title) {
          <li t0SidebarMenuItem>
            <ng-container t0Menu presentation="auto">
              <button
                t0MenuTrigger
                data-sidebar="menu-button"
                data-size="default"
                [class]="[
                  menuButton(),
                  'data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground',
                ]"
              >
                {{ item.title }} <svg lucideEllipsis class="ml-auto" />
              </button>
              @if (item.items?.length) {
                <div
                  t0MenuContent
                  [side]="sidebar.state().isMobile ? 'bottom' : 'right'"
                  [align]="sidebar.state().isMobile ? 'end' : 'start'"
                  class="min-w-56 rounded-lg"
                >
                  <ng-container *t0PopupLazy>
                    <span t0MenuHighlight></span>
                    @for (subItem of item.items; track subItem.title) {
                      <div t0MenuItem [value]="subItem.title">{{ subItem.title }}</div>
                    }
                  </ng-container>
                </div>
              }
            </ng-container>
          </li>
        }
      </ul>
    </div>
  `,
})
export class NavMain {
  readonly items = input.required<readonly NavMainItem[]>();

  protected readonly sidebar = inject(SidebarProvider);
  protected readonly menuButton = sidebarMenuButtonVariants;
}
