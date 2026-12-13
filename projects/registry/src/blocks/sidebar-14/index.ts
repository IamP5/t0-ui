import { Component } from '@angular/core';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar/sidebar';
import { AppSidebar } from './components/app-sidebar';

@Component({
  selector: 't0-sidebar-14',
  imports: [
    AppSidebar,
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    SidebarInset,
    SidebarProvider,
    SidebarTrigger,
  ],
  template: `
    <div t0SidebarProvider>
      <main t0SidebarInset>
        <header class="flex h-16 shrink-0 items-center gap-2 border-b px-4">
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
          <button t0SidebarTrigger class="-mr-1 ml-auto rotate-180"></button>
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
      <t0-app-sidebar side="right" />
    </div>
  `,
})
export class Sidebar14 {}
