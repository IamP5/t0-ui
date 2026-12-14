import { Component, computed, signal } from '@angular/core';
import { Treemap, TreemapButton, TreemapItem, TreemapLabel, TreemapValue, type TreemapLevel } from '@/components/ui/treemap/treemap';

interface Route {
  readonly name: string;
  readonly requests: number;
  /** The part of them that failed, in percent. */
  readonly errors: number;
}

@Component({
  selector: 'docs-treemap-details-demo',
  imports: [Treemap, TreemapButton, TreemapItem, TreemapLabel, TreemapValue],
  template: `
    <div class="flex w-full max-w-md flex-col gap-3">
      <ul t0Treemap aria-label="Requests by route">
        @for (route of routes; track route.name) {
          <li [t0TreemapItem]="route.name" [value]="route.requests" [level]="level(route)">
            <button t0TreemapButton [attr.aria-pressed]="route.name === chosen()" (click)="chosen.set(route.name)">
              <span t0TreemapLabel>{{ route.name }}</span>
              <span t0TreemapValue>{{ route.requests }}</span>
            </button>
          </li>
        }
      </ul>
      <p class="text-sm text-muted-foreground" aria-live="polite">{{ details() }}</p>
    </div>
  `,
})
export class TreemapDetailsDemo {
  protected readonly routes: readonly Route[] = [
    { name: '/search', requests: 5200, errors: 0.2 },
    { name: '/cart', requests: 2900, errors: 1.4 },
    { name: '/checkout', requests: 2100, errors: 3.8 },
    { name: '/orders', requests: 1200, errors: 0.4 },
    { name: '/profile', requests: 700, errors: 0.1 },
    { name: '/login', requests: 420, errors: 2.1 },
    { name: '/invoices', requests: 160, errors: 0.6 },
    { name: '/export', requests: 90, errors: 4.5 },
  ];
  protected readonly chosen = signal('/export');
  protected readonly details = computed(() => {
    const { name, requests, errors } = this.routes.find((route) => route.name === this.chosen())!;
    return name + ': ' + requests + ' requests, ' + errors + '% failed';
  });

  protected level({ errors }: Route): TreemapLevel {
    return errors > 3 ? 4 : errors > 1 ? 3 : errors > 0.3 ? 2 : 1;
  }
}
