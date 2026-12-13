import { Component } from '@angular/core';
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from '@/components/ui/breadcrumb/breadcrumb';
import { Separator } from '@/components/ui/separator/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar/sidebar';
import { AppSidebar } from './components/app-sidebar';

@Component({
  selector: 't0-sidebar-12',
  imports: [
    AppSidebar,
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbList,
    BreadcrumbPage,
    Separator,
    SidebarInset,
    SidebarProvider,
    SidebarTrigger,
  ],
  template: `
    <div t0SidebarProvider>
      <t0-app-sidebar />
      <main t0SidebarInset>
        <header class="sticky top-0 flex h-16 shrink-0 items-center gap-2 border-b bg-background px-4">
          <button t0SidebarTrigger class="-ml-1"></button>
          <div t0Separator orientation="vertical" class="mr-2 data-[orientation=vertical]:h-4"></div>
          <nav t0Breadcrumb>
            <ol t0BreadcrumbList>
              <li t0BreadcrumbItem>
                <span t0BreadcrumbPage>October 2024</span>
              </li>
            </ol>
          </nav>
        </header>
        <div class="flex flex-1 flex-col gap-4 p-4">
          <div class="grid auto-rows-min gap-4 md:grid-cols-5">
            @for (index of tiles; track index) {
              <div class="aspect-square rounded-xl bg-muted/50"></div>
            }
          </div>
        </div>
      </main>
    </div>
  `,
})
export class Sidebar12 {
  protected readonly tiles = Array.from({ length: 20 }, (_, index) => index);
}
