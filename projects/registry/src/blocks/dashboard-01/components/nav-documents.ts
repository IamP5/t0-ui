import { Component, inject, input } from '@angular/core';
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
import { cn } from '@/lib/utils';
import { TablerIcon, type TablerIconName } from './icons';

export interface NavDocument {
  name: string;
  url: string;
  icon: TablerIconName;
}

@Component({
  selector: 't0-nav-documents',
  imports: [
    Menu,
    MenuContent,
    MenuHighlight,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    TablerIcon,
  ],
  hostDirectives: [SidebarGroup],
  host: { class: 'group-data-[collapsible=icon]:hidden' },
  template: `
    <div t0SidebarGroupLabel>Documents</div>
    <ul t0SidebarMenu>
      @for (item of items(); track item.name) {
        <li t0SidebarMenuItem>
          <a t0SidebarMenuButton [href]="item.url">
            <svg [tablerIcon]="item.icon" />
            <span>{{ item.name }}</span>
          </a>
          <ng-container t0Menu presentation="auto">
            <!-- A menu trigger cannot also be a menu action, so it takes the look as classes. -->
            <button t0MenuTrigger data-sidebar="menu-action" [attr.aria-label]="'Actions for ' + item.name" [class]="menuAction">
              <svg tablerIcon="dots" />
            </button>
            <div
              t0MenuContent
              class="w-24 rounded-lg"
              [side]="sidebar.state().isMobile ? 'bottom' : 'right'"
              [align]="sidebar.state().isMobile ? 'end' : 'start'"
            >
              <ng-container *t0PopupLazy>
                <span t0MenuHighlight></span>
                <div t0MenuItem value="open">
                  <svg tablerIcon="folder" />
                  <span>Open</span>
                </div>
                <div t0MenuItem value="share">
                  <svg tablerIcon="share-3" />
                  <span>Share</span>
                </div>
                <div t0MenuSeparator></div>
                <div t0MenuItem value="delete" variant="destructive">
                  <svg tablerIcon="trash" />
                  <span>Delete</span>
                </div>
              </ng-container>
            </div>
          </ng-container>
        </li>
      }
      <li t0SidebarMenuItem>
        <button t0SidebarMenuButton class="text-sidebar-foreground/70">
          <svg tablerIcon="dots" class="text-sidebar-foreground/70" />
          <span>More</span>
        </button>
      </li>
    </ul>
  `,
})
export class NavDocuments {
  readonly items = input.required<readonly NavDocument[]>();

  protected readonly sidebar = inject(SidebarProvider);
  protected readonly menuAction = cn(sidebarMenuActionClasses, sidebarMenuActionHoverClasses, 'rounded-sm data-open:bg-accent');
}
