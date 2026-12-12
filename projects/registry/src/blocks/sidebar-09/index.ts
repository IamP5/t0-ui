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
  selector: 't0-sidebar-09',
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
    <div t0SidebarProvider [style.--sidebar-width]="'350px'">
      <t0-app-sidebar />
      <main t0SidebarInset>
        <header class="sticky top-0 flex shrink-0 items-center gap-2 border-b bg-background p-4">
          <button t0SidebarTrigger class="-ml-1"></button>
          <div t0Separator orientation="vertical" class="mr-2 data-[orientation=vertical]:h-4"></div>
          <nav t0Breadcrumb>
            <ol t0BreadcrumbList>
              <li t0BreadcrumbItem class="hidden md:block">
                <a t0BreadcrumbLink href="#">All Inboxes</a>
              </li>
              <li t0BreadcrumbSeparator class="hidden md:block"></li>
              <li t0BreadcrumbItem>
                <span t0BreadcrumbPage>Inbox</span>
              </li>
            </ol>
          </nav>
        </header>
        <div class="flex flex-1 flex-col gap-4 p-4">
          @for (index of rows; track index) {
            <div class="aspect-video h-12 w-full rounded-lg bg-muted/50"></div>
          }
        </div>
      </main>
    </div>
  `,
})
export class Sidebar09 {
  protected readonly rows = Array.from({ length: 24 }, (_, index) => index);
}
