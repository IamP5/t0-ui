import { Component } from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from '@/components/ui/sidebar/sidebar';
import { Calendars } from './calendars';
import { DatePicker } from './date-picker';
import { NavUser } from './nav-user';

// This is sample data.
const data = {
  user: {
    name: 'shadcn',
    email: 'm@example.com',
    avatar: 'https://github.com/shadcn.png',
  },
  calendars: [
    { name: 'My Calendars', items: ['Personal', 'Work', 'Family'] },
    { name: 'Favorites', items: ['Holidays', 'Birthdays'] },
    { name: 'Other', items: ['Travel', 'Reminders', 'Deadlines'] },
  ],
};

@Component({
  selector: 't0-sidebar-right',
  imports: [
    Calendars,
    DatePicker,
    LucidePlus,
    NavUser,
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarSeparator,
  ],
  host: { class: 'contents' },
  template: `
    <aside t0Sidebar collapsible="none" class="sticky top-0 h-svh border-l max-lg:hidden lg:flex" aria-label="Calendars">
      <div t0SidebarHeader class="h-16 border-b border-sidebar-border">
        <t0-nav-user [user]="data.user" />
      </div>
      <div t0SidebarContent>
        <t0-date-picker />
        <div t0SidebarSeparator class="mx-0"></div>
        <t0-calendars [calendars]="data.calendars" />
      </div>
      <div t0SidebarFooter>
        <ul t0SidebarMenu>
          <li t0SidebarMenuItem>
            <button t0SidebarMenuButton>
              <svg lucidePlus />
              <span>New Calendar</span>
            </button>
          </li>
        </ul>
      </div>
    </aside>
  `,
})
export class SidebarRight {
  protected readonly data = data;
}
