import { Component } from '@angular/core';
import { LucideChevronRight } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';

@Component({
  selector: 'docs-card-small-demo',
  imports: [Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, LucideChevronRight],
  template: `
    <div t0Card size="sm" class="mx-auto w-full max-w-xs">
      <div t0CardHeader>
        <div t0CardTitle>{{ featureName }}</div>
        <div t0CardDescription>Weekly snapshots. No more manual exports.</div>
      </div>
      <div t0CardContent>
        <ul class="grid gap-2 py-2 text-sm">
          @for (point of points; track point) {
            <li class="flex gap-2">
              <svg lucideChevronRight class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <span>{{ point }}</span>
            </li>
          }
        </ul>
      </div>
      <div t0CardFooter class="flex-col gap-2">
        <button t0Button size="sm" class="w-full">Set up scheduled reports</button>
        <button t0Button variant="outline" size="sm" class="w-full">See what's new</button>
      </div>
    </div>
  `,
})
export class CardSmallDemo {
  protected readonly featureName = 'Scheduled reports';
  protected readonly points = [
    'Choose a schedule (daily, or weekly).',
    'Send to channels or specific teammates.',
    'Include charts, tables, and key metrics.',
  ];
}
