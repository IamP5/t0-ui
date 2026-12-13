import { Component } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { Label } from '@/components/ui/label/label';
import { SidebarGroup, SidebarGroupContent, SidebarInput } from '@/components/ui/sidebar/sidebar';

@Component({
  selector: 'form[t0SearchForm]',
  imports: [Label, LucideSearch, SidebarGroup, SidebarGroupContent, SidebarInput],
  host: { '(submit)': '$event.preventDefault()' },
  template: `
    <div t0SidebarGroup class="py-0">
      <div t0SidebarGroupContent class="relative">
        <label t0Label for="search" class="sr-only">Search</label>
        <input t0SidebarInput id="search" placeholder="Search the docs..." class="pl-8" />
        <svg
          lucideSearch
          class="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 opacity-50 select-none"
        />
      </div>
    </div>
  `,
})
export class SearchForm {}
