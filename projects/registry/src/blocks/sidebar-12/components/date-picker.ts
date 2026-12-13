import { Component } from '@angular/core';
import { Calendar } from '@/components/ui/calendar/calendar';
import { SidebarGroup, SidebarGroupContent } from '@/components/ui/sidebar/sidebar';

// shadcn finds today by its `bg-accent` class. This calendar marks today with `data-today`.
@Component({
  selector: 't0-date-picker',
  imports: [Calendar, SidebarGroup, SidebarGroupContent],
  host: { class: 'contents' },
  template: `
    <div t0SidebarGroup class="px-0">
      <div t0SidebarGroupContent>
        <div
          t0Calendar
          aria-label="Date"
          class="[&_[role=gridcell]]:w-[33px] [&_[role=gridcell][data-today]]:bg-sidebar-primary [&_[role=gridcell][data-today]]:text-sidebar-primary-foreground"
        ></div>
      </div>
    </div>
  `,
})
export class DatePicker {}
