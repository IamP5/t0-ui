import { Component, computed, signal } from '@angular/core';
import { LucideSearch, LucideX } from '@lucide/angular';
import {
  ExpandingSearch,
  ExpandingSearchInput,
  ExpandingSearchTrigger,
} from '@/components/ui/expanding-search/expanding-search';
import { InputGroupAddon, InputGroupButton } from '@/components/ui/input-group/input-group';

const people = ['Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Katherine Johnson'];

@Component({
  selector: 'docs-expanding-search-filter-demo',
  imports: [
    ExpandingSearch,
    ExpandingSearchInput,
    ExpandingSearchTrigger,
    InputGroupAddon,
    InputGroupButton,
    LucideSearch,
    LucideX,
  ],
  template: `
    <div class="flex h-52 w-full max-w-xs flex-col gap-3">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-sm font-medium">People</h2>
        <div t0ExpandingSearch aria-label="Search people">
          <button t0ExpandingSearchTrigger><svg lucideSearch /></button>
          <input #field t0ExpandingSearchInput type="search" placeholder="Search people" autocomplete="off" [(value)]="query" />
          @if (query()) {
            <div t0InputGroupAddon align="inline-end">
              <button t0InputGroupButton size="icon-xs" aria-label="Clear" (action)="query.set(''); field.focus()">
                <svg lucideX />
              </button>
            </div>
          }
        </div>
      </div>
      <ul class="flex flex-col gap-2 text-sm">
        @for (person of found(); track person) {
          <li>{{ person }}</li>
        } @empty {
          <li class="text-muted-foreground">Nobody has that name.</li>
        }
      </ul>
    </div>
  `,
})
export class ExpandingSearchFilterDemo {
  protected readonly query = signal('');
  protected readonly found = computed(() => {
    const query = this.query().trim().toLowerCase();
    return people.filter((person) => person.toLowerCase().includes(query));
  });
}
