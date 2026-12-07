import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';

@Component({
  selector: 't0-weekly-fitness-summary',
  imports: [Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Weekly Fitness Summary</div>
        <div t0CardDescription>Calories and workout load by day</div>
      </div>
      <div t0CardContent class="flex flex-col gap-4">
        <div class="grid grid-cols-7 gap-1.5">
          @for (day of week; track $index) {
            <div class="rounded-md p-1.5 text-center ring ring-border">
              <div class="text-sm text-muted-foreground">{{ day.day }}</div>
              <div class="relative mt-1 h-16 overflow-hidden rounded-sm bg-muted">
                <div class="absolute inset-x-0 bottom-0 rounded-sm bg-chart-3" [style.height.%]="day.load"></div>
              </div>
            </div>
          }
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button class="w-full">View details</button>
      </div>
    </div>
  `,
})
export class WeeklyFitnessSummary {
  protected readonly week = [
    { day: 'M', load: 84 },
    { day: 'T', load: 52 },
    { day: 'W', load: 73 },
    { day: 'T', load: 66 },
    { day: 'F', load: 91 },
    { day: 'S', load: 48 },
    { day: 'S', load: 61 },
  ];
}
