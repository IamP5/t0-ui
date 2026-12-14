import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { CardStack, CardStackItem, type CardStackDismissal } from '@/components/ui/card-stack/card-stack';
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty/empty';

@Component({
  selector: 'docs-card-stack-lab',
  imports: [Button, Card, CardDescription, CardHeader, CardStack, CardStackItem, CardTitle, Empty, EmptyHeader, EmptyTitle],
  template: `
    <div class="grid w-full max-w-2xl gap-8 sm:grid-cols-2">
      <div t0CardStack #full="t0CardStack" aria-label="Full stack">
        @for (name of names; track name) {
          <div t0CardStackItem [value]="name" [attr.aria-label]="'Full: ' + name">
            <div t0Card>
              <div t0CardHeader>
                <div t0CardTitle>{{ name }}</div>
                <div t0CardDescription>Four cards, three of them in view</div>
              </div>
            </div>
          </div>
        }
      </div>
      <div t0CardStack aria-label="Started stack" [defaultDismissed]="gone">
        @for (name of names; track name) {
          <div t0CardStackItem [value]="name" [attr.aria-label]="'Gone: ' + name">
            <div t0Card>
              <div t0CardHeader>
                <div t0CardTitle>{{ name }}</div>
                <div t0CardDescription>The first card was gone at the start</div>
              </div>
            </div>
          </div>
        }
      </div>
      <div t0CardStack aria-label="Single stack">
        <div t0CardStackItem value="only" aria-label="Only card">
          <div t0Card size="sm">
            <div t0CardHeader>
              <div t0CardTitle>Only card</div>
              <div t0CardDescription>With a control: it does not start a drag when it is pressed</div>
            </div>
            <div class="px-(--card-spacing)"><button t0Button size="sm" variant="outline">Inside</button></div>
          </div>
        </div>
      </div>
      <div t0CardStack aria-label="Finished stack" [defaultDismissed]="[{ value: 'last', direction: 'right' }]">
        <div t0Empty>
          <div t0EmptyHeader><div t0EmptyTitle>Nothing left</div></div>
        </div>
        <div t0CardStackItem value="last" aria-label="Last card">
          <div t0Card>
            <div t0CardHeader>
              <div t0CardTitle>Last card</div>
              <div t0CardDescription>It left before the page opened</div>
            </div>
          </div>
        </div>
      </div>
      <div t0CardStack aria-label="Loose stack" class="[--card-stack-peek:--spacing(4)] [--card-stack-shrink:0.08]">
        @for (name of names; track name) {
          <div t0CardStackItem [value]="name" [attr.aria-label]="'Loose: ' + name">
            <div t0Card>
              <div t0CardHeader>
                <div t0CardTitle>{{ name }}</div>
                <div t0CardDescription>More of each card shows</div>
              </div>
            </div>
          </div>
        }
      </div>
      <div class="flex flex-wrap items-start gap-2">
        <button t0Button size="sm" variant="outline" (action)="full.swipe('left')">Swipe left</button>
        <button t0Button size="sm" variant="outline" (action)="full.swipe('right')">Swipe right</button>
        <button t0Button size="sm" variant="outline" (action)="full.undo()">Undo</button>
        <button t0Button size="sm" variant="outline" (action)="full.reset()">Reset</button>
      </div>
    </div>
  `,
})
export class CardStackLab {
  protected readonly names = ['First', 'Second', 'Third', 'Fourth'];
  protected readonly gone: readonly CardStackDismissal[] = [{ value: 'First', direction: 'left' }];
}
