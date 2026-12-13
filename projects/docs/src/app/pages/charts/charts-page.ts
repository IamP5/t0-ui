import { Component, computed, input } from '@angular/core';
import { PageNav } from '../../site/page-nav';
import { PageFrame } from '../page-frame';
import { StyleNewYorkV4 } from '../style-new-york-v4';
import { ChartDisplay } from './chart-display';
import { ChartsNav } from './charts-nav';
import { findChartGroup } from './charts';

// Upstream draws twelve slots for every type: a chart in each slot it has one for, a dashed box in the others.
const SLOTS = 12;

// Upstream's charts layout and page: the hero, the nav of chart types, then a grid of the type's charts.
// Upstream's chart cards are new-york-v4 components, so the grid is drawn in that style.
@Component({
  selector: 'docs-charts-page',
  imports: [ChartDisplay, ChartsNav, PageFrame, PageNav, StyleNewYorkV4],
  host: { class: 'contents' },
  template: `
    <docs-page-frame
      class="grow-0"
      heading="Beautiful Charts &amp; Graphs"
      description="A collection of ready-to-use chart components built using Unovis. From basic charts to rich data displays, copy and paste into your apps."
    />
    <div sitePageNav id="charts">
      <docs-charts-nav [active]="type()" />
    </div>
    <div class="container-wrapper flex-1">
      <div class="container pb-6">
        <section docsStyleNewYorkV4 class="theme-container">
          <div class="grid flex-1 gap-12 lg:gap-24">
            <h2 class="sr-only">{{ heading() }}</h2>
            @if (!group()?.cards?.length) {
              <p class="text-center text-sm text-muted-foreground">There are no {{ type() }} charts yet.</p>
            }
            @if (group(); as group) {
              <div class="grid flex-1 scroll-mt-20 items-stretch gap-10 md:grid-cols-2 md:gap-6 lg:grid-cols-3 xl:gap-10">
                @for (card of group.cards.slice(0, slots); track card.name) {
                  <docs-chart-display [group]="group" [card]="card" [class]="card.fullWidth ? 'md:col-span-2 lg:col-span-3' : ''" />
                }
                @for (slot of emptySlots(); track slot) {
                  <div class="hidden aspect-square w-full rounded-lg border border-dashed xl:block"></div>
                }
              </div>
            }
          </div>
        </section>
      </div>
    </div>
  `,
})
export class ChartsPage {
  /** The `:type` route parameter. */
  readonly type = input.required<string>();

  /** Upstream's page shows the first twelve charts of a type: two of its fourteen radar charts are not on it. */
  protected readonly slots = SLOTS;

  protected readonly group = computed(() => findChartGroup(this.type()));
  protected readonly heading = computed(() => this.type().charAt(0).toUpperCase() + this.type().slice(1) + ' Charts');
  protected readonly emptySlots = computed(() =>
    Array.from({ length: Math.max(0, SLOTS - (this.group()?.cards.length ?? 0)) }, (_, index) => index),
  );
}
