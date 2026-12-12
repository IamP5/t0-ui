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
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  sidebarMenuButtonVariants,
} from '@/components/ui/sidebar/sidebar';

export interface NavMainItem {
  readonly title: string;
  readonly icon?: LucideIconInput;
  readonly isActive?: boolean;
  readonly items?: readonly { readonly title: string }[];
}

// One element holds one ui-sdk part, so each menu button is its collapsible's trigger, with the
// look of a menu button. shadcn also gives it a tooltip, shown while the sidebar is collapsed to
// icons; a tooltip and a collapsible on one button would be two controls with one name.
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
          <li
            t0SidebarMenuItem
            t0Collapsible
            [defaultOpen]="item.isActive ?? false"
            class="group/collapsible"
          >
            <button
              t0CollapsibleTrigger
              data-sidebar="menu-button"
              data-size="default"
              [class]="menuButton()"
            >
              @if (item.icon) {
                <svg [lucideIcon]="item.icon" />
              }
              <span>{{ item.title }}</span>
              <svg
                lucideChevronRight
                class="ml-auto transition-transform duration-200 group-data-open/collapsible:rotate-90"
              />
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
          </li>
        }
      </ul>
    </div>
  `,
})
export class NavMain {
  readonly items = input.required<readonly NavMainItem[]>();

  protected readonly menuButton = sidebarMenuButtonVariants;
}
