import { Component } from '@angular/core';
import { Sidebar, SidebarInset, SidebarProvider } from '@/components/ui/sidebar/sidebar';
import { AppSidebar } from './components/app-sidebar';
import { ChartAreaInteractive } from './components/chart-area-interactive';
import { DataTable } from './components/data-table';
import { SectionCards } from './components/section-cards';
import { SiteHeader } from './components/site-header';
import { data } from './data';

@Component({
  selector: 't0-dashboard-01',
  imports: [AppSidebar, ChartAreaInteractive, DataTable, SectionCards, Sidebar, SidebarInset, SidebarProvider, SiteHeader],
  host: { class: 'contents' },
  template: `
    <div t0SidebarProvider [style.--sidebar-width]="'calc(var(--spacing) * 72)'" [style.--header-height]="'calc(var(--spacing) * 12)'">
      <aside t0Sidebar collapsible="offcanvas" variant="inset" aria-label="Main navigation">
        <t0-app-sidebar />
      </aside>
      <main t0SidebarInset>
        <t0-site-header />
        <div class="flex flex-1 flex-col">
          <div class="@container/main flex flex-1 flex-col gap-2">
            <div class="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <t0-section-cards />
              <div class="px-4 lg:px-6">
                <t0-chart-area-interactive />
              </div>
              <t0-data-table [data]="data" />
            </div>
          </div>
        </div>
      </main>
    </div>
  `,
})
export class Dashboard01 {
  protected readonly data = data;
}
