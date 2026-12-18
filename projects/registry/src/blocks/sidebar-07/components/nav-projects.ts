import { Component, inject, input } from '@angular/core';
import {
  LucideDynamicIcon,
  LucideEllipsis,
  LucideFolder,
  LucideForward,
  type LucideIconInput,
  LucideTrash,
} from '@lucide/angular';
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

export interface Project {
  readonly name: string;
  readonly icon: LucideIconInput;
}

// One element holds one ui-sdk part, so each row's action is its menu's trigger, with the look of
// a menu action that shows on hover. shadcn names every action "More", as the row below them is
// named; here each action is named for its project, so an agent can tell them apart.
@Component({
  selector: 't0-nav-projects',
  imports: [
    LucideDynamicIcon,
    LucideEllipsis,
    LucideFolder,
    LucideForward,
    LucideTrash,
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
      <div t0SidebarGroupLabel>Projects</div>
      <ul t0SidebarMenu>
        @for (item of projects(); track item.name) {
          <li t0SidebarMenuItem>
            <a t0SidebarMenuButton href="#">
              <svg [lucideIcon]="item.icon" />
              <span>{{ item.name }}</span>
            </a>
            <ng-container t0Menu presentation="auto">
              <button t0MenuTrigger data-sidebar="menu-action" [class]="menuAction">
                <svg lucideEllipsis />
                <span class="sr-only">{{ optionsOf(item) }}</span>
              </button>
              <div
                t0MenuContent
                class="w-48 rounded-lg"
                [side]="sidebar.state().isMobile ? 'bottom' : 'right'"
                [align]="sidebar.state().isMobile ? 'end' : 'start'"
              >
                <ng-container *t0PopupLazy>
                  <span t0MenuHighlight></span>
                  <div t0MenuItem value="view">
                    <svg lucideFolder class="text-muted-foreground" />
                    <span>View Project</span>
                  </div>
                  <div t0MenuItem value="share">
                    <svg lucideForward class="text-muted-foreground" />
                    <span>Share Project</span>
                  </div>
                  <div t0MenuSeparator></div>
                  <div t0MenuItem value="delete">
                    <svg lucideTrash class="text-muted-foreground" />
                    <span>Delete Project</span>
                  </div>
                </ng-container>
              </div>
            </ng-container>
          </li>
        }
        <li t0SidebarMenuItem>
          <button t0SidebarMenuButton class="text-sidebar-foreground/70">
            <svg lucideEllipsis class="text-sidebar-foreground/70" />
            <span>More</span>
          </button>
        </li>
      </ul>
    </div>
  `,
})
export class NavProjects {
  readonly projects = input.required<readonly Project[]>();

  protected readonly sidebar = inject(SidebarProvider);
  protected readonly optionsOf = (project: Project) => `${project.name.split(' ')[0]} options`;
  protected readonly menuAction = [sidebarMenuActionClasses, sidebarMenuActionHoverClasses];
}
