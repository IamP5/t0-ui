import { Component, input } from '@angular/core';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar/sidebar';
import { TablerIcon } from './icons';
import type { NavItem } from './nav-main';

@Component({
  selector: 't0-nav-secondary',
  imports: [SidebarGroupContent, SidebarMenu, SidebarMenuButton, SidebarMenuItem, TablerIcon],
  hostDirectives: [{ directive: SidebarGroup, inputs: ['class'] }],
  template: `
    <div t0SidebarGroupContent>
      <ul t0SidebarMenu>
        @for (item of items(); track item.title) {
          <li t0SidebarMenuItem>
            <a t0SidebarMenuButton [href]="item.url">
              @if (item.icon; as icon) {
                <svg [tablerIcon]="icon" />
              }
              <span>{{ item.title }}</span>
            </a>
          </li>
        }
      </ul>
    </div>
  `,
})
export class NavSecondary {
  readonly items = input.required<readonly NavItem[]>();
}
