import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { CardStack, CardStackItem } from '@/components/ui/card-stack/card-stack';

const TIPS = ['Press ? to see every shortcut', 'Drag a file onto a chat to send it', 'Star a project to pin it', 'Type / to run a command'];

@Component({
  selector: 'docs-card-stack-list-demo',
  imports: [Button, Card, CardDescription, CardHeader, CardStack, CardStackItem, CardTitle],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-4">
      <div t0CardStack #stack="t0CardStack" aria-label="Tips" class="sm:[--card-stack-bleed:--spacing(32)] lg:[--card-stack-bleed:--spacing(39)]" (dismiss)="next(stack)">
        @for (tip of tips(); track tip.id) {
          <div t0CardStackItem [value]="'' + tip.id" [attr.aria-label]="tip.text">
            <div t0Card size="sm">
              <div t0CardHeader>
                <div t0CardTitle>{{ tip.text }}</div>
                <div t0CardDescription>Tip {{ tip.id }}</div>
              </div>
            </div>
          </div>
        }
      </div>
      <button t0Button variant="outline" class="self-center" (action)="stack.swipe('left')">Next tip</button>
    </div>
  `,
})
export class CardStackListDemo {
  protected readonly tips = signal(TIPS.map((text, index) => ({ id: index + 1, text })));

  /** Puts a new card under the stack, and takes out the cards that left before this one. */
  protected next(stack: CardStack): void {
    const gone = stack.history().map(({ value }) => value);
    this.tips.update((tips) => {
      const id = tips.at(-1)!.id + 1;
      return [...tips.filter((tip) => !gone.includes(String(tip.id))), { id, text: TIPS[(id - 1) % TIPS.length]! }];
    });
  }
}
