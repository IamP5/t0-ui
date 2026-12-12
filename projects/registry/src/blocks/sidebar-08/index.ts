import { Component } from '@angular/core';
import {
  LucideBookOpen,
  LucideBot,
  LucideChartPie,
  LucideCommand,
  LucideFrame,
  LucideLifeBuoy,
  LucideMap,
  LucideSend,
  LucideSettings2,
  LucideSquareTerminal,
} from '@lucide/angular';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';
import { Separator } from '@/components/ui/separator/separator';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar/sidebar';
import { NavMain } from './components/nav-main';
import { NavProjects } from './components/nav-projects';
import { NavSecondary } from './components/nav-secondary';
import { NavUser } from './components/nav-user';

// This is sample data.
const data = {
  user: {
    name: 'shadcn',
    email: 'm@example.com',
    avatar: 'https://github.com/shadcn.png',
  },
  navMain: [
    {
      title: 'Playground',
      icon: LucideSquareTerminal,
      isActive: true,
      items: [{ title: 'History' }, { title: 'Starred' }, { title: 'Settings' }],
    },
    {
      title: 'Models',
      icon: LucideBot,
      items: [{ title: 'Genesis' }, { title: 'Explorer' }, { title: 'Quantum' }],
    },
    {
      title: 'Documentation',
      icon: LucideBookOpen,
      items: [
        { title: 'Introduction' },
        { title: 'Get Started' },
        { title: 'Tutorials' },
        { title: 'Changelog' },
      ],
    },
    {
      title: 'Settings',
      icon: LucideSettings2,
      items: [{ title: 'General' }, { title: 'Team' }, { title: 'Billing' }, { title: 'Limits' }],
    },
  ],
  navSecondary: [
    { title: 'Support', icon: LucideLifeBuoy },
    { title: 'Feedback', icon: LucideSend },
  ],
  projects: [
    { name: 'Design Engineering', icon: LucideFrame },
    { name: 'Sales & Marketing', icon: LucideChartPie },
    { name: 'Travel', icon: LucideMap },
  ],
};

// shadcn's AppSidebar draws the sidebar element itself. Here the element is written in this
// template, so the sidebar and the inset stay siblings, as the inset's `peer-*` classes need.
@Component({
  selector: 't0-sidebar-08',
  imports: [
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    NavMain,
    LucideCommand,
    NavProjects,
    NavSecondary,
    NavUser,
    Separator,
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
    SidebarTrigger,
  ],
  template: `
    <div t0SidebarProvider>
      <aside t0Sidebar variant="inset" aria-label="Main navigation">
        <div t0SidebarHeader>
          <ul t0SidebarMenu>
            <li t0SidebarMenuItem>
              <a t0SidebarMenuButton size="lg" href="#">
                <div
                  class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
                >
                  <svg lucideCommand class="size-4" />
                </div>
                <div class="grid flex-1 text-left text-sm leading-tight">
                  <span class="truncate font-medium">Acme Inc</span>
                  <span class="truncate text-xs">Enterprise</span>
                </div>
              </a>
            </li>
          </ul>
        </div>
        <div t0SidebarContent>
          <t0-nav-main [items]="data.navMain" />
          <t0-nav-projects [projects]="data.projects" />
          <t0-nav-secondary [items]="data.navSecondary" groupClass="mt-auto" />
        </div>
        <div t0SidebarFooter>
          <t0-nav-user [user]="data.user" />
        </div>
      </aside>
      <main t0SidebarInset>
        <header class="flex h-16 shrink-0 items-center gap-2">
          <div class="flex items-center gap-2 px-4">
            <button t0SidebarTrigger class="-ml-1"></button>
            <div
              t0Separator
              orientation="vertical"
              class="mr-2 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-auto"
            ></div>
            <nav t0Breadcrumb>
              <ol t0BreadcrumbList>
                <li t0BreadcrumbItem class="hidden md:block">
                  <a t0BreadcrumbLink href="#">Build Your Application</a>
                </li>
                <li t0BreadcrumbSeparator class="hidden md:block"></li>
                <li t0BreadcrumbItem>
                  <span t0BreadcrumbPage>Data Fetching</span>
                </li>
              </ol>
            </nav>
          </div>
        </header>
        <div class="flex flex-1 flex-col gap-4 p-4 pt-0">
          <div class="grid auto-rows-min gap-4 md:grid-cols-3">
            <div class="aspect-video rounded-xl bg-muted/50"></div>
            <div class="aspect-video rounded-xl bg-muted/50"></div>
            <div class="aspect-video rounded-xl bg-muted/50"></div>
          </div>
          <div class="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min"></div>
        </div>
      </main>
    </div>
  `,
})
export class Sidebar08 {
  protected readonly data = data;
}
