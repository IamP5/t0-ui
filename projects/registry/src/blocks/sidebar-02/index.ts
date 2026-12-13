import { Component } from '@angular/core';
import { LucideChevronRight } from '@lucide/angular';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from '@/components/ui/collapsible/collapsible';
import { Separator } from '@/components/ui/separator/separator';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from '@/components/ui/sidebar/sidebar';
import { SearchForm } from './components/search-form';
import { VersionSwitcher } from './components/version-switcher';

// This is sample data.
const data = {
  versions: ['1.0.1', '1.1.0-alpha', '2.0.0-beta1'],
  navMain: [
    {
      title: 'Getting Started',
      items: [{ title: 'Installation' }, { title: 'Project Structure' }],
    },
    {
      title: 'Build Your Application',
      items: [
        { title: 'Routing' },
        { title: 'Data Fetching', isActive: true },
        { title: 'Rendering' },
        { title: 'Caching' },
        { title: 'Styling' },
        { title: 'Optimizing' },
        { title: 'Configuring' },
        { title: 'Testing' },
        { title: 'Authentication' },
        { title: 'Deploying' },
        { title: 'Upgrading' },
        { title: 'Examples' },
      ],
    },
    {
      title: 'API Reference',
      items: [
        { title: 'Components' },
        { title: 'File Conventions' },
        { title: 'Functions' },
        { title: 'next.config.js Options' },
        { title: 'CLI' },
        { title: 'Edge Runtime' },
      ],
    },
    {
      title: 'Architecture',
      items: [
        { title: 'Accessibility' },
        { title: 'Fast Refresh' },
        { title: 'Next.js Compiler' },
        { title: 'Supported Browsers' },
        { title: 'Turbopack' },
      ],
    },
    {
      title: 'Community',
      items: [{ title: 'Contribution Guide' }],
    },
  ],
};

// shadcn's AppSidebar draws the sidebar element itself. Here the element is written in this
// template, so the sidebar and the inset stay siblings, as the inset's `peer-*` classes need.
// Each group label is the collapsible's trigger: the label directive brings its look, the trigger
// its behavior.
@Component({
  selector: 't0-sidebar-02',
  imports: [
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideChevronRight,
    SearchForm,
    Separator,
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
    SidebarRail,
    SidebarTrigger,
    VersionSwitcher,
  ],
  template: `
    <div t0SidebarProvider>
      <aside t0Sidebar aria-label="Documentation">
        <div t0SidebarHeader>
          <t0-version-switcher [versions]="data.versions" [defaultVersion]="data.versions[0]" />
          <form t0SearchForm></form>
        </div>
        <div t0SidebarContent class="gap-0">
          <!-- We create a collapsible SidebarGroup for each parent. -->
          @for (group of data.navMain; track group.title) {
            <div t0Collapsible [title]="group.title" [defaultOpen]="true" class="group/collapsible">
              <div t0SidebarGroup>
                <button
                  t0CollapsibleTrigger
                  t0SidebarGroupLabel
                  class="group/label text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                >
                  {{ group.title }}
                  <svg
                    lucideChevronRight
                    class="ml-auto transition-transform group-data-open/collapsible:rotate-90"
                  />
                </button>
                <div t0CollapsiblePanel>
                  <div t0SidebarGroupContent>
                    <ul t0SidebarMenu>
                      @for (item of group.items; track item.title) {
                        <li t0SidebarMenuItem>
                          <a t0SidebarMenuButton href="#" [isActive]="item.isActive ?? false">{{
                            item.title
                          }}</a>
                        </li>
                      }
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          }
        </div>
        <button t0SidebarRail></button>
      </aside>
      <main t0SidebarInset>
        <header
          class="sticky top-0 flex h-16 shrink-0 items-center gap-2 border-b bg-background px-4"
        >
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
        </header>
        <div class="flex flex-1 flex-col gap-4 p-4">
          @for (index of tiles; track index) {
            <div class="aspect-video h-12 w-full rounded-lg bg-muted/50"></div>
          }
        </div>
      </main>
    </div>
  `,
})
export class Sidebar02 {
  protected readonly data = data;
  protected readonly tiles = Array.from({ length: 24 }, (_, index) => index);
}
