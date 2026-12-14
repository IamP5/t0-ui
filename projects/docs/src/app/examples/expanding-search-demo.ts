import { Component } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import {
  ExpandingSearch,
  ExpandingSearchInput,
  ExpandingSearchTrigger,
} from '@/components/ui/expanding-search/expanding-search';

@Component({
  selector: 'docs-expanding-search-demo',
  imports: [ExpandingSearch, ExpandingSearchInput, ExpandingSearchTrigger, LucideSearch],
  template: `
    <div t0ExpandingSearch aria-label="Search projects">
      <button t0ExpandingSearchTrigger><svg lucideSearch /></button>
      <input t0ExpandingSearchInput type="search" placeholder="Search projects" autocomplete="off" />
    </div>
  `,
})
export class ExpandingSearchDemo {}
