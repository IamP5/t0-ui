import { Component, input } from '@angular/core';
import { LucideCheck, LucideChevronRight } from '@lucide/angular';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from '@/components/ui/sidebar/sidebar';

export interface CalendarList {
  name: string;
  items: string[];
}

// The group label is the collapsible's trigger. One element holds one ui-sdk part, so the trigger
// takes the group label's classes and its `data-sidebar`.
const groupLabel =
  'flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-motion-moderate ease-motion-linear group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0';

@Component({
  selector: 't0-calendars',
  imports: [
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideCheck,
    LucideChevronRight,
    SidebarGroup,
    SidebarGroupContent,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarSeparator,
  ],
  host: { class: 'contents' },
  template: `
    @for (calendar of calendars(); track calendar.name; let index = $index) {
      <div t0SidebarGroup class="py-0">
        <div t0Collapsible [defaultOpen]="index === 0" class="group/collapsible">
          <button t0CollapsibleTrigger data-sidebar="group-label" [class]="label">
            {{ calendar.name }}
            <svg lucideChevronRight class="ml-auto transition-transform group-data-open/collapsible:rotate-90" />
          </button>
          <div t0CollapsiblePanel>
            <div t0SidebarGroupContent>
              <ul t0SidebarMenu>
                @for (item of calendar.items; track item; let itemIndex = $index) {
                  <li t0SidebarMenuItem>
                    <button t0SidebarMenuButton>
                      <div
                        [attr.data-active]="itemIndex < 2"
                        class="group/calendar-item flex aspect-square size-4 shrink-0 items-center justify-center rounded-sm border border-sidebar-border text-sidebar-primary-foreground data-[active=true]:border-sidebar-primary data-[active=true]:bg-sidebar-primary"
                      >
                        <svg lucideCheck class="hidden size-3 group-data-[active=true]/calendar-item:block" />
                      </div>
                      {{ item }}
                    </button>
                  </li>
                }
              </ul>
            </div>
          </div>
        </div>
      </div>
      <div t0SidebarSeparator class="mx-0"></div>
    }
  `,
})
export class Calendars {
  readonly calendars = input.required<CalendarList[]>();

  protected readonly label = [
    groupLabel,
    'group/label w-full text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
  ];
}
