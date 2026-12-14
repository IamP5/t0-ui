import { Component, signal } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import {
  ExpandingSearch,
  ExpandingSearchInput,
  ExpandingSearchTrigger,
} from '@/components/ui/expanding-search/expanding-search';

@Component({
  selector: 'docs-expanding-search-form-demo',
  imports: [ExpandingSearch, ExpandingSearchInput, ExpandingSearchTrigger, LucideSearch],
  template: `
    <div class="flex w-full max-w-xs flex-col items-start gap-3">
      <form t0ExpandingSearch aria-label="Search orders" defaultOpen (submit)="$event.preventDefault(); sent.set(query())">
        <button t0ExpandingSearchTrigger><svg lucideSearch /></button>
        <input t0ExpandingSearchInput type="search" name="q" placeholder="Order number" autocomplete="off" [(value)]="query" />
      </form>
      <p class="text-sm text-muted-foreground" role="status">{{ sent() ? 'Searched for ' + sent() : 'Press Enter to search.' }}</p>
    </div>
  `,
})
export class ExpandingSearchFormDemo {
  protected readonly query = signal('');
  protected readonly sent = signal('');
}
