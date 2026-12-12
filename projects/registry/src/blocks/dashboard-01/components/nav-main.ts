import { Component, input } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar/sidebar';
import { TablerIcon, type TablerIconName } from './icons';

export interface NavItem {
  title: string;
  url: string;
  icon?: TablerIconName;
}

@Component({
  selector: 't0-nav-main',
  imports: [Button, SidebarGroupContent, SidebarMenu, SidebarMenuButton, SidebarMenuItem, TablerIcon],
  hostDirectives: [{ directive: SidebarGroup, inputs: ['class'] }],
  template: `
    <div t0SidebarGroupContent class="flex flex-col gap-2">
      <ul t0SidebarMenu>
        <li t0SidebarMenuItem class="flex items-center gap-2">
          <button
            t0SidebarMenuButton
            class="min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
          >
            <svg tablerIcon="circle-plus-filled" />
            <span>Quick Create</span>
          </button>
          <button t0Button size="icon" variant="outline" class="size-8 group-data-[collapsible=icon]:opacity-0">
            <svg tablerIcon="mail" />
            <span class="sr-only">Inbox</span>
          </button>
        </li>
      </ul>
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
export class NavMain {
  readonly items = input.required<readonly NavItem[]>();
}
