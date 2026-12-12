import { Component, input } from '@angular/core';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar/sidebar';
import { TablerIcon } from '@/blocks/dashboard-01/components/icons';
import type { NavItem } from '@/blocks/dashboard-01/components/nav-main';

// Upstream's examples/dashboard/components/nav-main.tsx: the block's, with a label and no Quick Create.
@Component({
  selector: 'docs-dashboard-nav-main',
  imports: [SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, TablerIcon],
  hostDirectives: [SidebarGroup],
  template: `
    <div t0SidebarGroupContent>
      <div t0SidebarGroupLabel>Home</div>
      <ul t0SidebarMenu>
        @for (item of items(); track item.title) {
          <li t0SidebarMenuItem>
            <button t0SidebarMenuButton>
              @if (item.icon; as icon) {
                <svg [tablerIcon]="icon" />
              }
              <span>{{ item.title }}</span>
            </button>
          </li>
        }
      </ul>
    </div>
  `,
})
export class DashboardNavMain {
  readonly items = input.required<readonly NavItem[]>();
}
