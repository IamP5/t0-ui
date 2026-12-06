import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';

@Component({
  selector: 'docs-card-lab',
  imports: [Badge, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle],
  template: `
    <div class="grid gap-6 sm:grid-cols-2">
      @for (size of sizes; track size) {
        <div t0Card [size]="size">
          <div t0CardHeader>
            <div t0CardTitle>Notifications, {{ size }}</div>
            <div t0CardDescription>Choose what we send you.</div>
            <div t0CardAction><span t0Badge variant="secondary">Beta</span></div>
          </div>
          <div t0CardContent>Receipts go to your email. Product news comes once a month.</div>
          <div t0CardFooter class="justify-between text-xs">
            <span>Updated today</span>
            <span>3 channels</span>
          </div>
        </div>
      }
    </div>
  `,
})
export class CardLab {
  protected readonly sizes = ['default', 'sm'] as const;
}
