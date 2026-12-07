import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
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
  imports: [
    Badge,
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
  ],
  template: `
    <div class="grid items-start gap-6 sm:grid-cols-2">
      @for (size of sizes; track size) {
        <div t0Card [size]="size">
          <div t0CardHeader>
            <div t0CardTitle>Every part, {{ size }}</div>
            <div t0CardDescription>Choose what we send you.</div>
            <div t0CardAction><span t0Badge variant="secondary">Beta</span></div>
          </div>
          <div t0CardContent>Receipts go to your email. Product news comes once a month.</div>
          <div t0CardFooter class="justify-between text-xs">
            <span>Updated today</span>
            <span>3 channels</span>
          </div>
        </div>

        <div t0Card [size]="size">
          <div t0CardHeader class="border-b">
            <div t0CardTitle>Header with a border, {{ size }}</div>
            <div t0CardAction>
              <button t0Button variant="outline" size="sm">Edit {{ size }}</button>
            </div>
          </div>
          <div t0CardContent>No description, no footer. The card keeps its bottom padding.</div>
        </div>

        <div t0Card [size]="size">
          <div t0CardHeader>
            <div t0CardTitle>Title only, {{ size }}</div>
          </div>
          <div t0CardContent>The header has one column when it holds no action.</div>
          <div t0CardFooter class="gap-2">
            <button t0Button>Save {{ size }}</button>
            <button t0Button variant="outline">Cancel {{ size }}</button>
          </div>
        </div>

        <div t0Card [size]="size">
          <img
            alt="A gray placeholder"
            class="aspect-video w-full bg-muted object-cover"
            src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E"
          />
          <div t0CardHeader>
            <div t0CardTitle>Image first, {{ size }}</div>
            <div t0CardDescription>The card drops its top padding and rounds the image.</div>
          </div>
        </div>
      }
    </div>
  `,
})
export class CardLab {
  protected readonly sizes = ['default', 'sm'] as const;
}
