import { Component, computed, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { CardStack, CardStackItem, type CardStackDismissal } from '@/components/ui/card-stack/card-stack';

@Component({
  selector: 'docs-card-stack-controlled-demo',
  imports: [Button, Card, CardDescription, CardHeader, CardStack, CardStackItem, CardTitle],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-4">
      <div t0CardStack #stack="t0CardStack" aria-label="Candidates" class="sm:[--card-stack-bleed:--spacing(32)] lg:[--card-stack-bleed:--spacing(39)]" [(dismissed)]="dismissed">
        @for (person of people; track person.name) {
          <div t0CardStackItem [value]="person.name" [attr.aria-label]="person.name">
            <div t0Card size="sm">
              <div t0CardHeader>
                <div t0CardTitle>{{ person.name }}</div>
                <div t0CardDescription>{{ person.role }}</div>
              </div>
            </div>
          </div>
        }
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button t0Button variant="outline" focusableWhenDisabled [disabled]="stack.empty()" (action)="stack.swipe('left')">Pass</button>
        <button t0Button variant="outline" focusableWhenDisabled [disabled]="stack.empty()" (action)="stack.swipe('right')">Shortlist</button>
      </div>
      <p class="text-center text-sm text-muted-foreground">{{ shortlist() || 'Nobody is on the shortlist yet.' }}</p>
    </div>
  `,
})
export class CardStackControlledDemo {
  protected readonly people = [
    { name: 'Ada Osei', role: 'Product designer' },
    { name: 'Marco Bianchi', role: 'Design engineer' },
    { name: 'Yuki Tanaka', role: 'Brand designer' },
    { name: 'Lena Vogt', role: 'Researcher' },
  ];
  protected readonly dismissed = signal<readonly CardStackDismissal[]>([{ value: 'Ada Osei', direction: 'right' }]);
  protected readonly shortlist = computed(() =>
    this.dismissed()
      .filter(({ direction }) => direction === 'right')
      .map(({ value }) => value)
      .join(', '),
  );
}
