import { Component } from '@angular/core';
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from '@/components/ui/breadcrumb/breadcrumb';
import { Separator } from '@/components/ui/separator/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar/sidebar';
import { AppSidebar } from './components/app-sidebar';
import { NavActions } from './components/nav-actions';

@Component({
  selector: 't0-sidebar-10',
  imports: [
    AppSidebar,
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbList,
    BreadcrumbPage,
    NavActions,
    Separator,
    SidebarInset,
    SidebarProvider,
    SidebarTrigger,
  ],
  template: `
    <div t0SidebarProvider>
      <t0-app-sidebar />
      <main t0SidebarInset>
        <header class="flex h-14 shrink-0 items-center gap-2">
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
          <div class="ml-auto px-3">
            <t0-nav-actions />
          </div>
        </header>
        <div class="flex flex-1 flex-col gap-4 px-4 py-10">
          <div class="mx-auto h-24 w-full max-w-3xl rounded-xl bg-muted/50"></div>
          <div class="mx-auto h-full w-full max-w-3xl rounded-xl bg-muted/50"></div>
        </div>
      </main>
    </div>
  `,
})
export class Sidebar10 {}
