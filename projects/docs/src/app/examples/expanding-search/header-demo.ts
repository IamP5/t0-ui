import { Component } from '@angular/core';
import { LucideBell, LucideSearch } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  ExpandingSearch,
  ExpandingSearchInput,
  ExpandingSearchTrigger,
} from '@/components/ui/expanding-search/expanding-search';

@Component({
  selector: 'docs-expanding-search-header-demo',
  imports: [Button, ExpandingSearch, ExpandingSearchInput, ExpandingSearchTrigger, LucideBell, LucideSearch],
  template: `
    <header class="flex w-full max-w-md items-center gap-2 border-b pb-3">
      <h2 class="truncate font-medium">Projects</h2>
      <div t0ExpandingSearch aria-label="Search projects" class="ms-auto">
        <button t0ExpandingSearchTrigger><svg lucideSearch /></button>
        <input t0ExpandingSearchInput type="search" placeholder="Search projects" autocomplete="off" />
      </div>
      <button t0Button variant="outline" size="icon" aria-label="Notifications"><svg lucideBell /></button>
    </header>
  `,
})
export class ExpandingSearchHeaderDemo {}
