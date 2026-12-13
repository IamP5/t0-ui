import { Component, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { Badge } from '@/components/ui/badge/badge';
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { override } from '@/lib/utils';
import { TablerIcon } from './icons';

const CARDS = [
  { label: 'Total Revenue', value: '$1,250.00', change: '+12.5%', up: true, note: 'Trending up this month', detail: 'Visitors for the last 6 months' },
  { label: 'New Customers', value: '1,234', change: '-20%', up: false, note: 'Down 20% this period', detail: 'Acquisition needs attention' },
  { label: 'Active Accounts', value: '45,678', change: '+12.5%', up: true, note: 'Strong user retention', detail: 'Engagement exceed targets' },
  { label: 'Growth Rate', value: '4.5%', change: '+4.5%', up: true, note: 'Steady performance increase', detail: 'Meets growth projections' },
] as const;

@Component({
  selector: 't0-section-cards',
  imports: [Badge, Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle, TablerIcon],
  host: { '[class]': 'classes()' },
  template: `
    @for (card of cards; track card.label) {
      <div t0Card class="@container/card">
        <div t0CardHeader>
          <div t0CardDescription>{{ card.label }}</div>
          <div t0CardTitle class="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">{{ card.value }}</div>
          <div t0CardAction>
            <span t0Badge variant="outline">
              <svg [tablerIcon]="card.up ? 'trending-up' : 'trending-down'" />
              {{ card.change }}
            </span>
          </div>
        </div>
        <div t0CardFooter class="flex-col items-start gap-1.5 text-sm">
          <div class="line-clamp-1 flex gap-2 font-medium">
            {{ card.note }} <svg [tablerIcon]="card.up ? 'trending-up' : 'trending-down'" class="size-4" />
          </div>
          <div class="text-muted-foreground">{{ card.detail }}</div>
        </div>
      </div>
    }
  `,
})
export class SectionCards {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly cards = CARDS;
  protected readonly classes = computed(() =>
    override(
      'grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card',
      this.userClass(),
    ),
  );
}
