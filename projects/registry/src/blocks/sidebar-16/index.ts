import { Component } from '@angular/core';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar/sidebar';
import { AppSidebar } from './components/app-sidebar';
import { SiteHeader } from './components/site-header';

@Component({
  selector: 't0-sidebar-16',
  imports: [AppSidebar, SidebarInset, SidebarProvider, SiteHeader],
  template: `
    <div class="[--header-height:calc(--spacing(14))]">
      <div t0SidebarProvider class="flex flex-col">
        <t0-site-header />
        <div class="flex flex-1">
          <t0-app-sidebar />
          <main t0SidebarInset>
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
      </div>
    </div>
  `,
})
export class Sidebar16 {}
