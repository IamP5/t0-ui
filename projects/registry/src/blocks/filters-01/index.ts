import { Component, computed, linkedSignal, signal, viewChild } from '@angular/core';
import { LucideCheck, LucideSearch } from '@lucide/angular';
import { Badge } from '@/components/ui/badge/badge';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Chip, ChipGroup } from '@/components/ui/chip-group/chip-group';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty/empty';
import { ExpandingSearch, ExpandingSearchInput, ExpandingSearchTrigger } from '@/components/ui/expanding-search/expanding-search';
import {
  FloatingButtonGroup,
  FloatingButtonGroupItem,
  FloatingButtonGroupSeparator,
} from '@/components/ui/floating-button-group/floating-button-group';
import { Flip, FlipItem } from '@/lib/flip';
import { Presence, presenceList } from '@/lib/presence';
import { ANY_PRICE, PriceFilter, type PriceRange } from './components/price-filter';
import { KINDS, STAYS } from './components/stays';

@Component({
  selector: 't0-filters-01',
  imports: [
    Badge,
    Card,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Chip,
    ChipGroup,
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyTitle,
    ExpandingSearch,
    ExpandingSearchInput,
    ExpandingSearchTrigger,
    Flip,
    FlipItem,
    FloatingButtonGroup,
    FloatingButtonGroupItem,
    FloatingButtonGroupSeparator,
    LucideCheck,
    LucideSearch,
    Presence,
    PriceFilter,
  ],
  host: { class: 'flex min-h-svh w-full justify-center p-4 pb-24 md:p-10 md:pb-24' },
  template: `
    <section aria-labelledby="stays-title" class="flex w-full max-w-5xl flex-col gap-4 outline-none">
      <header class="flex items-center gap-2">
        <h1 id="stays-title" class="truncate font-heading text-xl font-semibold">Places to stay</h1>
        <div t0ExpandingSearch aria-label="Search places" class="ms-auto">
          <button t0ExpandingSearchTrigger><svg lucideSearch /></button>
          <input t0ExpandingSearchInput type="search" placeholder="Search places" autocomplete="off" [(value)]="query" />
        </div>
      </header>
      <div class="flex flex-wrap items-center gap-2">
        <div t0ChipGroup multiple [(value)]="kinds" aria-label="Kind of place">
          @for (kind of allKinds; track kind) {
            <button t0Chip [value]="kind"><svg lucideCheck data-show="selected" /> {{ kind }}</button>
          }
        </div>
        <t0-price-filter [range]="price()" (rangeChange)="price.set($event)" />
      </div>
      <p role="status" class="text-sm text-muted-foreground tabular-nums">{{ found().length }} of {{ total }} places</p>
      <ul t0Flip class="grid empty:hidden gap-4 sm:grid-cols-2 lg:grid-cols-3">
        @for (row of rows(); track row.item.name) {
          <li
            class="motion-presence motion-fade motion-zoom"
            [t0FlipItem]="row.item.name"
            [t0Presence]="row.present"
            [presenceEnter]="row.added"
            (exited)="row.done()"
          >
            <div t0Card size="sm">
              <div t0CardHeader>
                <h2 t0CardTitle>{{ row.item.name }}</h2>
                <p t0CardDescription>{{ row.item.place }}</p>
              </div>
              <div t0CardFooter class="justify-between gap-2">
                <span class="text-sm tabular-nums">\${{ row.item.price }} a night</span>
                <span t0Badge variant="secondary">{{ row.item.kind }}</span>
              </div>
            </div>
          </li>
        }
      </ul>
      @if (!rows().length) {
        <div t0Empty class="border border-dashed">
          <div t0EmptyHeader>
            <div t0EmptyTitle>No place fits</div>
            <div t0EmptyDescription>Try another search, or take off a filter.</div>
          </div>
        </div>
      }
      <div
        t0FloatingButtonGroup
        [open]="count() > 0"
        [presenceEnter]="false"
        aria-label="Filters that are on"
        class="fixed inset-x-4 bottom-6 z-40 mx-auto"
      >
        <span class="px-2 text-muted-foreground tabular-nums">{{ shownCount() }} {{ shownCount() === 1 ? 'filter' : 'filters' }} on</span>
        <div t0FloatingButtonGroupSeparator></div>
        <button t0FloatingButtonGroupItem (click)="clear()">Clear all</button>
      </div>
    </section>
  `,
})
export class Filters01 {
  protected readonly allKinds = KINDS;
  protected readonly total = STAYS.length;

  protected readonly query = signal('');
  protected readonly kinds = signal<string[]>([]);
  protected readonly price = signal<PriceRange>(ANY_PRICE);
  private readonly search = viewChild.required(ExpandingSearch);

  protected readonly found = computed(() => {
    const query = this.query().trim().toLowerCase();
    const kinds = this.kinds();
    const [low, high] = this.price();
    return STAYS.filter(
      ({ name, place, kind, price }) =>
        (!kinds.length || kinds.includes(kind)) && price >= low && price <= high && (name + ' ' + place).toLowerCase().includes(query),
    );
  });
  protected readonly rows = presenceList(this.found, ({ name }) => name);

  /** Each chip, the price and the search count as one. */
  protected readonly count = computed(
    () => this.kinds().length + (this.query().trim() ? 1 : 0) + (this.price()[0] > ANY_PRICE[0] || this.price()[1] < ANY_PRICE[1] ? 1 : 0),
  );
  // The bar is still on its way out when no filter is on, so it keeps the last count.
  protected readonly shownCount = linkedSignal<number, number>({
    source: this.count,
    computation: (count, previous) => count || (previous?.value ?? 0),
  });

  protected clear(): void {
    this.kinds.set([]);
    this.price.set(ANY_PRICE);
    this.query.set('');
    this.search().collapse();
  }
}
