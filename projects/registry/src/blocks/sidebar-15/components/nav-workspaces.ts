import { Component, input } from '@angular/core';
import { LucideChevronRight, LucideEllipsis, LucidePlus } from '@lucide/angular';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  sidebarMenuActionClasses,
  sidebarMenuActionHoverClasses,
} from '@/components/ui/sidebar/sidebar';

export interface Workspace {
  name: string;
  emoji: string;
  pages: { name: string; emoji: string }[];
}

// shadcn's two row actions carry no name. Here each says what it does and to which workspace, and
// the row with the toggle is the collapsible, as in shadcn.
@Component({
  selector: 't0-nav-workspaces',
  imports: [
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideChevronRight,
    LucideEllipsis,
    LucidePlus,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuAction,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
  ],
  host: { class: 'contents' },
  template: `
    <div t0SidebarGroup>
      <div t0SidebarGroupLabel>Workspaces</div>
      <div t0SidebarGroupContent>
        <ul t0SidebarMenu>
          @for (workspace of workspaces(); track workspace.name) {
            <li t0SidebarMenuItem t0Collapsible>
              <a t0SidebarMenuButton href="#">
                <span>{{ workspace.emoji }}</span>
                <span>{{ workspace.name }}</span>
              </a>
              <button
                t0CollapsibleTrigger
                data-sidebar="menu-action"
                [class]="toggle"
                [attr.aria-label]="'Pages of ' + workspace.name"
              >
                <svg lucideChevronRight />
              </button>
              <button t0SidebarMenuAction showOnHover [attr.aria-label]="'Add a page to ' + workspace.name">
                <svg lucidePlus />
              </button>
              <div t0CollapsiblePanel>
                <ul t0SidebarMenuSub>
                  @for (page of workspace.pages; track page.name) {
                    <li t0SidebarMenuSubItem>
                      <a t0SidebarMenuSubButton href="#">
                        <span>{{ page.emoji }}</span>
                        <span>{{ page.name }}</span>
                      </a>
                    </li>
                  }
                </ul>
              </div>
            </li>
          }
          <li t0SidebarMenuItem>
            <button t0SidebarMenuButton class="text-sidebar-foreground/70" aria-label="More workspaces">
              <svg lucideEllipsis />
              <span>More</span>
            </button>
          </li>
        </ul>
      </div>
    </div>
  `,
})
export class NavWorkspaces {
  readonly workspaces = input.required<Workspace[]>();

  protected readonly toggle = [
    sidebarMenuActionClasses,
    sidebarMenuActionHoverClasses,
    'left-2 bg-sidebar-accent text-sidebar-accent-foreground data-open:rotate-90',
  ];
}
