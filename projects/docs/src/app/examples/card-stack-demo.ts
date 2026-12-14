import { Component } from '@angular/core';
import { LucideBookmark, LucideUndo2, LucideX } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { CardStack, CardStackItem } from '@/components/ui/card-stack/card-stack';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty/empty';

@Component({
  selector: 'docs-card-stack-demo',
  imports: [
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardStack,
    CardStackItem,
    CardTitle,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyTitle,
    LucideBookmark,
    LucideUndo2,
    LucideX,
  ],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-4">
      <div t0CardStack #stack="t0CardStack" aria-label="Places to visit" class="sm:[--card-stack-bleed:--spacing(24)] lg:[--card-stack-bleed:--spacing(31)]">
        @if (stack.empty()) {
          <div t0Empty>
            <div t0EmptyHeader>
              <div t0EmptyTitle>That was the last place</div>
              <div t0EmptyDescription>Go through them again, or come back tomorrow.</div>
            </div>
            <div t0EmptyContent>
              <button t0Button variant="outline" size="sm" (action)="stack.reset()">Start over</button>
            </div>
          </div>
        }
        @for (place of places; track place.name) {
          <div t0CardStackItem [value]="place.name" [attr.aria-label]="place.name">
            <div t0Card>
              <div t0CardHeader>
                <div t0CardTitle>{{ place.name }}</div>
                <div t0CardDescription>{{ place.country }}</div>
              </div>
              <div t0CardContent>
                <p>{{ place.note }}</p>
              </div>
            </div>
          </div>
        }
      </div>
      <p role="status" class="sr-only">{{ stack.empty() ? 'No more places' : '' }}</p>
      <div class="flex justify-center gap-2">
        <button t0Button variant="outline" focusableWhenDisabled [disabled]="stack.empty()" (action)="stack.swipe('left')"><svg lucideX data-icon="inline-start" /> Skip</button>
        <button t0Button variant="ghost" size="icon" aria-label="Undo" focusableWhenDisabled [disabled]="!stack.history().length" (action)="stack.undo()"><svg lucideUndo2 /></button>
        <button t0Button focusableWhenDisabled [disabled]="stack.empty()" (action)="stack.swipe('right')"><svg lucideBookmark data-icon="inline-start" /> Save</button>
      </div>
    </div>
  `,
})
export class CardStackDemo {
  protected readonly places = [
    { name: 'Lisbon', country: 'Portugal', note: 'Tiled streets, steep trams, and the sea at the end of most of them.' },
    { name: 'Kyoto', country: 'Japan', note: 'Temples before breakfast, and small bars down by the river after dark.' },
    { name: 'Oaxaca', country: 'Mexico', note: 'Markets, mole, and a short drive to the mountain villages.' },
    { name: 'Tbilisi', country: 'Georgia', note: 'Sulphur baths, long dinners, and balconies over the old town.' },
  ];
}
