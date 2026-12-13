import { Component, inject } from '@angular/core';
import { LucidePanelLeft, LucideSearch } from '@lucide/angular';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';
import { Button } from '@/components/ui/button/button';
import { Label } from '@/components/ui/label/label';
import { Separator } from '@/components/ui/separator/separator';
import { SidebarInput, SidebarProvider } from '@/components/ui/sidebar/sidebar';

// shadcn's SearchForm is the form at the end, written inline.
@Component({
  selector: 't0-site-header',
  imports: [
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    Button,
    Label,
    LucidePanelLeft,
    LucideSearch,
    Separator,
    SidebarInput,
  ],
  host: { class: 'contents' },
  template: `
    <header class="sticky top-0 z-50 flex w-full items-center border-b bg-background">
      <div class="flex h-(--header-height) w-full items-center gap-2 px-4">
        <button
          t0Button
          class="h-8 w-8"
          variant="ghost"
          size="icon"
          aria-label="Toggle Sidebar"
          (action)="sidebar.toggle()"
        >
          <svg lucidePanelLeft />
        </button>
        <div t0Separator orientation="vertical" class="mr-2 data-[orientation=vertical]:h-4"></div>
        <nav t0Breadcrumb class="hidden sm:block">
          <ol t0BreadcrumbList>
            <li t0BreadcrumbItem>
              <a t0BreadcrumbLink href="#">Build Your Application</a>
            </li>
            <li t0BreadcrumbSeparator></li>
            <li t0BreadcrumbItem>
              <span t0BreadcrumbPage>Data Fetching</span>
            </li>
          </ol>
        </nav>
        <form class="w-full sm:ml-auto sm:w-auto" (submit)="$event.preventDefault()">
          <div class="relative">
            <label t0Label for="search" class="sr-only">Search</label>
            <input t0SidebarInput id="search" placeholder="Type to search..." class="h-8 pl-7" />
            <svg
              lucideSearch
              class="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 opacity-50 select-none"
            />
          </div>
        </form>
      </div>
    </header>
  `,
})
export class SiteHeader {
  protected readonly sidebar = inject(SidebarProvider);
}
