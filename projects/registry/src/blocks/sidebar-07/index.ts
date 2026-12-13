import { Component } from '@angular/core';
import {
  LucideAudioWaveform,
  LucideBookOpen,
  LucideBot,
  LucideChartPie,
  LucideCommand,
  LucideFrame,
  LucideGalleryVerticalEnd,
  LucideMap,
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
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from '@/components/ui/sidebar/sidebar';
import { NavMain } from './components/nav-main';
import { NavProjects } from './components/nav-projects';
import { NavUser } from './components/nav-user';
import { TeamSwitcher } from './components/team-switcher';

// This is sample data.
const data = {
  user: {
    name: 'shadcn',
    email: 'm@example.com',
    avatar: 'https://github.com/shadcn.png',
  },
  teams: [
    { name: 'Acme Inc', logo: LucideGalleryVerticalEnd, plan: 'Enterprise' },
    { name: 'Acme Corp.', logo: LucideAudioWaveform, plan: 'Startup' },
    { name: 'Evil Corp.', logo: LucideCommand, plan: 'Free' },
  ],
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
  projects: [
    { name: 'Design Engineering', icon: LucideFrame },
    { name: 'Sales & Marketing', icon: LucideChartPie },
    { name: 'Travel', icon: LucideMap },
  ],
};

// shadcn's AppSidebar draws the sidebar element itself. Here the element is written in this
// template, so the sidebar and the inset stay siblings, as the inset's `peer-*` classes need.
@Component({
  selector: 't0-sidebar-07',
  imports: [
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    NavMain,
    NavProjects,
    NavUser,
    Separator,
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarInset,
    SidebarProvider,
    SidebarRail,
    SidebarTrigger,
    TeamSwitcher,
  ],
  template: `
    <div t0SidebarProvider>
      <aside t0Sidebar collapsible="icon" aria-label="Main navigation">
        <div t0SidebarHeader>
          <t0-team-switcher [teams]="data.teams" />
        </div>
        <div t0SidebarContent>
          <t0-nav-main [items]="data.navMain" />
          <t0-nav-projects [projects]="data.projects" />
        </div>
        <div t0SidebarFooter>
          <t0-nav-user [user]="data.user" />
        </div>
        <button t0SidebarRail></button>
      </aside>
      <main t0SidebarInset>
        <header
          class="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12"
        >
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
export class Sidebar07 {
  protected readonly data = data;
}
