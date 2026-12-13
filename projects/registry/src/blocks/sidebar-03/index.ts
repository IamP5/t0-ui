import { Component } from '@angular/core';
import { LucideGalleryVerticalEnd } from '@lucide/angular';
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
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from '@/components/ui/sidebar/sidebar';

// This is sample data.
const data = {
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
@Component({
  selector: 't0-sidebar-03',
  imports: [
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    LucideGalleryVerticalEnd,
    Separator,
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarProvider,
    SidebarRail,
    SidebarTrigger,
  ],
  template: `
    <div t0SidebarProvider>
      <aside t0Sidebar aria-label="Documentation">
        <div t0SidebarHeader>
          <ul t0SidebarMenu>
            <li t0SidebarMenuItem>
              <a t0SidebarMenuButton size="lg" href="#">
                <div
                  class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
                >
                  <svg lucideGalleryVerticalEnd class="size-4" />
                </div>
                <div class="flex flex-col gap-0.5 leading-none">
                  <span class="font-medium">Documentation</span>
                  <span>v1.0.0</span>
                </div>
              </a>
            </li>
          </ul>
        </div>
        <div t0SidebarContent>
          <div t0SidebarGroup>
            <ul t0SidebarMenu>
              @for (group of data.navMain; track group.title) {
                <li t0SidebarMenuItem>
                  <a t0SidebarMenuButton href="#" class="font-medium">{{ group.title }}</a>
                  @if (group.items.length) {
                    <ul t0SidebarMenuSub>
                      @for (item of group.items; track item.title) {
                        <li t0SidebarMenuSubItem>
                          <a t0SidebarMenuSubButton href="#" [isActive]="item.isActive ?? false">{{
                            item.title
                          }}</a>
                        </li>
                      }
                    </ul>
                  }
                </li>
              }
            </ul>
          </div>
        </div>
        <button t0SidebarRail></button>
      </aside>
      <main t0SidebarInset>
        <header class="flex h-16 shrink-0 items-center gap-2 border-b">
          <div class="flex items-center gap-2 px-3">
            <button t0SidebarTrigger></button>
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
        <div class="flex flex-1 flex-col gap-4 p-4">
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
export class Sidebar03 {
  protected readonly data = data;
}
