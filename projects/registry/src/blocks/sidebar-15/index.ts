import { Component } from '@angular/core';
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from '@/components/ui/breadcrumb/breadcrumb';
import { Separator } from '@/components/ui/separator/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar/sidebar';
import { SidebarLeft } from './components/sidebar-left';
import { SidebarRight } from './components/sidebar-right';

@Component({
  selector: 't0-sidebar-15',
  imports: [
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbList,
    BreadcrumbPage,
    Separator,
    SidebarInset,
    SidebarLeft,
    SidebarProvider,
    SidebarRight,
    SidebarTrigger,
  ],
  template: `
    <div t0SidebarProvider>
      <t0-sidebar-left />
      <main t0SidebarInset>
        <header class="sticky top-0 flex h-14 shrink-0 items-center gap-2 bg-background">
          <div class="flex flex-1 items-center gap-2 px-3">
            <button t0SidebarTrigger></button>
            <div t0Separator orientation="vertical" class="mr-2 data-[orientation=vertical]:h-4"></div>
            <nav t0Breadcrumb>
              <ol t0BreadcrumbList>
                <li t0BreadcrumbItem>
                  <span t0BreadcrumbPage class="line-clamp-1">Project Management & Task Tracking</span>
                </li>
              </ol>
            </nav>
          </div>
        </header>
        <div class="flex flex-1 flex-col gap-4 p-4">
          <div class="mx-auto h-24 w-full max-w-3xl rounded-xl bg-muted/50"></div>
          <div class="mx-auto h-[100vh] w-full max-w-3xl rounded-xl bg-muted/50"></div>
        </div>
      </main>
      <t0-sidebar-right />
    </div>
  `,
})
export class Sidebar15 {}
