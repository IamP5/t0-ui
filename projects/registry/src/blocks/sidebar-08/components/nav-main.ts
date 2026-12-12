import { Component, input } from '@angular/core';
import { LucideChevronRight, LucideDynamicIcon, type LucideIconInput } from '@lucide/angular';
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from '@/components/ui/collapsible/collapsible';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  sidebarMenuActionClasses,
} from '@/components/ui/sidebar/sidebar';

export interface NavMainItem {
  readonly title: string;
  readonly icon: LucideIconInput;
  readonly isActive?: boolean;
  readonly items?: readonly { readonly title: string }[];
}

// One element holds one ui-sdk part, so each row's action is its collapsible's trigger, with the
// look of a menu action. shadcn names every action "Toggle"; here each names its row, so an agent
// can tell them apart. shadcn's tooltip on the menu button shows only while the sidebar is
// collapsed to icons, which this inset sidebar never is, so it is left out.
@Component({
  selector: 't0-nav-main',
  imports: [
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideChevronRight,
    LucideDynamicIcon,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
  ],
  host: { class: 'contents' },
  template: `
    <div t0SidebarGroup>
      <div t0SidebarGroupLabel>Platform</div>
      <ul t0SidebarMenu>
        @for (item of items(); track item.title) {
          <li t0SidebarMenuItem t0Collapsible [defaultOpen]="item.isActive ?? false">
            <a t0SidebarMenuButton href="#">
              <svg [lucideIcon]="item.icon" />
              <span>{{ item.title }}</span>
            </a>
            @if (item.items?.length) {
              <button
                t0CollapsibleTrigger
                data-sidebar="menu-action"
                [class]="[menuAction, 'data-open:rotate-90']"
              >
                <svg lucideChevronRight />
                <span class="sr-only">Toggle {{ item.title }}</span>
              </button>
              <div t0CollapsiblePanel>
                <ul t0SidebarMenuSub>
                  @for (subItem of item.items; track subItem.title) {
                    <li t0SidebarMenuSubItem>
                      <a t0SidebarMenuSubButton href="#"
                        ><span>{{ subItem.title }}</span></a
                      >
                    </li>
                  }
                </ul>
              </div>
            }
          </li>
        }
      </ul>
    </div>
  `,
})
export class NavMain {
  readonly items = input.required<readonly NavMainItem[]>();

  protected readonly menuAction = sidebarMenuActionClasses;
}
