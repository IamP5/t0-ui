import { Component, input } from '@angular/core';
import { LucideDynamicIcon, type LucideIconInput } from '@lucide/angular';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar/sidebar';

export interface NavSecondaryItem {
  readonly title: string;
  readonly icon: LucideIconInput;
}

// `class` goes to the group, as shadcn spreads its props on it.
@Component({
  selector: 't0-nav-secondary',
  imports: [
    LucideDynamicIcon,
    SidebarGroup,
    SidebarGroupContent,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
  ],
  host: { class: 'contents' },
  template: `
    <div t0SidebarGroup [class]="groupClass()">
      <div t0SidebarGroupContent>
        <ul t0SidebarMenu>
          @for (item of items(); track item.title) {
            <li t0SidebarMenuItem>
              <a t0SidebarMenuButton size="sm" href="#">
                <svg [lucideIcon]="item.icon" />
                <span>{{ item.title }}</span>
              </a>
            </li>
          }
        </ul>
      </div>
    </div>
  `,
})
export class NavSecondary {
  readonly items = input.required<readonly NavSecondaryItem[]>();
  readonly groupClass = input('');
}
