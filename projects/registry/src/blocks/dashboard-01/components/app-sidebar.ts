import { Component } from '@angular/core';
import {
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar/sidebar';
import { TablerIcon } from './icons';
import { NavDocuments, type NavDocument } from './nav-documents';
import { NavMain, type NavItem } from './nav-main';
import { NavSecondary } from './nav-secondary';
import { NavUser, type NavUserData } from './nav-user';

export const user: NavUserData = {
  name: 'shadcn',
  email: 'm@example.com',
  avatar: 'https://github.com/shadcn.png',
};

export const navMain: NavItem[] = [
  { title: 'Dashboard', url: '#', icon: 'dashboard' },
  { title: 'Lifecycle', url: '#', icon: 'list-details' },
  { title: 'Analytics', url: '#', icon: 'chart-bar' },
  { title: 'Projects', url: '#', icon: 'folder' },
  { title: 'Team', url: '#', icon: 'users' },
];

export const navSecondary: NavItem[] = [
  { title: 'Settings', url: '#', icon: 'settings' },
  { title: 'Get Help', url: '#', icon: 'help' },
  { title: 'Search', url: '#', icon: 'search' },
];

export const documents: NavDocument[] = [
  { name: 'Data Library', url: '#', icon: 'database' },
  { name: 'Reports', url: '#', icon: 'report' },
  { name: 'Word Assistant', url: '#', icon: 'file-word' },
];

// What goes inside the sidebar. The page holds the Sidebar itself, because SidebarInset finds it as
// the element before it.
@Component({
  selector: 't0-app-sidebar',
  imports: [
    NavDocuments,
    NavMain,
    NavSecondary,
    NavUser,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    TablerIcon,
  ],
  host: { class: 'contents' },
  template: `
    <div t0SidebarHeader>
      <ul t0SidebarMenu>
        <li t0SidebarMenuItem>
          <a t0SidebarMenuButton href="#" class="p-1.5!">
            <svg tablerIcon="inner-shadow-top" class="size-5!" />
            <span class="text-base font-semibold">Acme Inc.</span>
          </a>
        </li>
      </ul>
    </div>
    <div t0SidebarContent>
      <t0-nav-main [items]="navMain" />
      <t0-nav-documents [items]="documents" />
      <t0-nav-secondary [items]="navSecondary" class="mt-auto" />
    </div>
    <div t0SidebarFooter>
      <t0-nav-user [user]="user" />
    </div>
  `,
})
export class AppSidebar {
  protected readonly user = user;
  protected readonly navMain = navMain;
  protected readonly navSecondary = navSecondary;
  protected readonly documents = documents;
}
