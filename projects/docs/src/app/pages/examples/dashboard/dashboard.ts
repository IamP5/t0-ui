import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from '@/components/ui/sidebar/sidebar';
import { documents, navMain, navSecondary, user } from '@/blocks/dashboard-01/components/app-sidebar';
import { ChartAreaInteractive } from '@/blocks/dashboard-01/components/chart-area-interactive';
import { DataTable } from '@/blocks/dashboard-01/components/data-table';
import { TablerIcon } from '@/blocks/dashboard-01/components/icons';
import { NavDocuments } from '@/blocks/dashboard-01/components/nav-documents';
import { NavSecondary } from '@/blocks/dashboard-01/components/nav-secondary';
import { NavUser } from '@/blocks/dashboard-01/components/nav-user';
import { SectionCards } from '@/blocks/dashboard-01/components/section-cards';
import { data } from '@/blocks/dashboard-01/data';
import { DashboardNavMain } from './nav-main';

// Upstream's app/(app)/examples/dashboard: the dashboard-01 block with a fixed sidebar, a "Home"
// label over the main nav, and Quick Create in the header. Under md it is a picture, as upstream's
// is: this app 1280px wide, taken from this page.
@Component({
  selector: 'docs-dashboard-example',
  imports: [
    Button,
    ChartAreaInteractive,
    DashboardNavMain,
    DataTable,
    NavDocuments,
    NavSecondary,
    NavUser,
    SectionCards,
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
    TablerIcon,
  ],
  host: { class: 'contents' },
  template: `
    <div class="md:hidden">
      <img src="/images/examples/dashboard-light.png" width="1280" height="1337" alt="Dashboard" class="block h-auto w-full dark:hidden" />
      <img src="/images/examples/dashboard-dark.png" width="1280" height="1337" alt="Dashboard" class="hidden h-auto w-full dark:block" />
    </div>
    <div
      t0SidebarProvider
      class="hidden md:flex"
      [style.--sidebar-width]="'calc(var(--spacing) * 64)'"
      [style.--header-height]="'calc(var(--spacing) * 12 + 1px)'"
    >
      <aside t0Sidebar collapsible="none" variant="sidebar" aria-label="Main navigation" class="h-auto border-r">
        <div t0SidebarHeader class="border-b">
          <ul t0SidebarMenu>
            <li t0SidebarMenuItem>
              <a t0SidebarMenuButton href="#" class="p-1.5!">
                <svg tablerIcon="inner-shadow-top" class="size-5!" />
                <span class="text-base font-semibold">Acme Inc.</span>
              </a>
            </li>
          </ul>
        </div>
        <div t0SidebarContent>
          <docs-dashboard-nav-main [items]="navMain" />
          <t0-nav-documents [items]="documents" />
          <t0-nav-secondary [items]="navSecondary" class="mt-auto" />
        </div>
        <div t0SidebarFooter>
          <t0-nav-user [user]="user" />
        </div>
      </aside>
      <main t0SidebarInset>
        <header
          class="sticky top-0 z-10 flex h-(--header-height) shrink-0 items-center gap-2 border-b bg-background/90 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)"
        >
          <div class="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
            <h1 class="text-base font-medium">Documents</h1>
            <div class="ml-auto flex items-center gap-2">
              <button t0Button size="sm" class="hidden h-7 sm:flex">
                <svg tablerIcon="circle-plus-filled" />
                <span>Quick Create</span>
              </button>
            </div>
          </div>
        </header>
        <div class="flex flex-1 flex-col">
          <div class="@container/main flex flex-1 flex-col gap-2">
            <div class="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <t0-section-cards class="*:data-[slot=card]:from-transparent *:data-[slot=card]:to-transparent" />
              <div class="px-4 lg:px-6">
                <t0-chart-area-interactive range="7d" />
              </div>
              <t0-data-table [data]="data" />
            </div>
          </div>
        </div>
      </main>
    </div>
  `,
})
export class DashboardExample {
  protected readonly data = data;
  protected readonly user = user;
  protected readonly navMain = navMain;
  protected readonly navSecondary = navSecondary;
  protected readonly documents = documents;
}
