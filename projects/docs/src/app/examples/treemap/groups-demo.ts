import { Component } from '@angular/core';
import { Treemap, TreemapItem, TreemapLabel, type TreemapColor } from '@/components/ui/treemap/treemap';

interface Region {
  readonly name: string;
  readonly color: TreemapColor;
  readonly countries: readonly { readonly name: string; readonly orders: number }[];
}

@Component({
  selector: 'docs-treemap-groups-demo',
  imports: [Treemap, TreemapItem, TreemapLabel],
  template: `
    <!-- A theme with chart colors of one hue does not tell the groups apart, so the map has three of its own. -->
    <ul
      t0Treemap
      aria-label="Orders by region"
      class="max-w-2xl [--chart-2:var(--color-emerald-500)] [--chart-3:var(--color-blue-500)] [--chart-4:var(--color-amber-500)] max-sm:aspect-square"
    >
      @for (region of regions; track region.name) {
        <li [t0TreemapItem]="region.name" [value]="total(region)" [color]="region.color" [level]="1">
          <span t0TreemapLabel>{{ region.name }}</span>
          <ul t0Treemap [attr.aria-label]="region.name" class="m-1 aspect-auto w-auto min-h-0 flex-1">
            @for (country of region.countries; track country.name) {
              <li [t0TreemapItem]="country.name" [value]="country.orders" [color]="region.color" [level]="3">
                <span t0TreemapLabel>{{ country.name }}</span>
                <span class="sr-only">{{ country.orders }} orders</span>
              </li>
            }
          </ul>
        </li>
      }
    </ul>
  `,
})
export class TreemapGroupsDemo {
  protected readonly regions: readonly Region[] = [
    {
      name: 'Europe',
      color: 2,
      countries: [{ name: 'Germany', orders: 420 }, { name: 'France', orders: 310 }, { name: 'Spain', orders: 180 }, { name: 'Italy', orders: 120 }],
    },
    {
      name: 'Americas',
      color: 3,
      countries: [{ name: 'Canada', orders: 330 }, { name: 'Brazil', orders: 240 }, { name: 'Mexico', orders: 110 }],
    },
    { name: 'Asia', color: 4, countries: [{ name: 'Japan', orders: 260 }, { name: 'India', orders: 190 }] },
  ];

  protected total(region: Region): number {
    return region.countries.reduce((sum, { orders }) => sum + orders, 0);
  }
}
