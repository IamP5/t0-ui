import { Component } from '@angular/core';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';
import { Separator } from '@/components/ui/separator/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar/sidebar';
import { AppSidebar } from './components/app-sidebar';

@Component({
  selector: 't0-sidebar-11',
  imports: [
    AppSidebar,
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    Separator,
    SidebarInset,
    SidebarProvider,
    SidebarTrigger,
  ],
  template: `
    <div t0SidebarProvider>
      <t0-app-sidebar />
      <main t0SidebarInset>
        <header class="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <button t0SidebarTrigger class="-ml-1"></button>
          <div t0Separator orientation="vertical" class="mr-2 data-[orientation=vertical]:h-4"></div>
          <nav t0Breadcrumb>
            <ol t0BreadcrumbList>
              <li t0BreadcrumbItem class="hidden md:block">
                <a t0BreadcrumbLink href="#">components</a>
              </li>
              <li t0BreadcrumbSeparator class="hidden md:block"></li>
              <li t0BreadcrumbItem class="hidden md:block">
                <a t0BreadcrumbLink href="#">ui</a>
              </li>
              <li t0BreadcrumbSeparator class="hidden md:block"></li>
              <li t0BreadcrumbItem>
                <span t0BreadcrumbPage>button.tsx</span>
              </li>
            </ol>
          </nav>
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
export class Sidebar11 {}
