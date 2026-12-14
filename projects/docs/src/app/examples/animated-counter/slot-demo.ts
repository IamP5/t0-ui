import { Component, computed, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card } from '@/components/ui/card/card';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const TICKETS = ['4072', '9315', '0688', '7254', '1849'];

@Component({
  selector: 'docs-animated-counter-slot-demo',
  imports: [Button, Card],
  template: `
    <div class="flex flex-col items-center gap-5">
      <p aria-live="polite" class="sr-only">Winning ticket {{ ticket() }}</p>
      <div
        t0Card
        aria-hidden="true"
        dir="ltr"
        class="flex-row gap-0 divide-x py-0 font-mono text-4xl font-semibold tabular-nums select-none"
      >
        @for (reel of reels(); track $index) {
          <span class="relative h-16 w-14 overflow-clip text-center">
            <span
              class="motion-roll absolute inset-x-0 top-0 [--motion-roll-count:30]"
              [style.--motion-roll-index]="reel"
              [style.--motion-index]="$index"
              [style.--motion-duration]="'calc(var(--motion-duration-slower) * ' + ($index + 2) + ')'"
            >
              @for (row of rows; track $index) {
                <span class="block h-16 leading-16">{{ row }}</span>
              }
            </span>
          </span>
        }
      </div>
      <button t0Button variant="outline" (action)="draw.set(draw() + 1)">Draw a ticket</button>
    </div>
  `,
})
export class AnimatedCounterSlotDemo {
  /** Three turns of the digits, so a reel has two whole turns to spin. */
  protected readonly rows = [...DIGITS, ...DIGITS, ...DIGITS];
  protected readonly draw = signal(0);
  protected readonly ticket = computed(() => TICKETS[this.draw() % TICKETS.length]!);
  /** The row each reel stops at: in the first turn and in the last one by turns, so each draw spins. */
  protected readonly reels = computed(() =>
    [...this.ticket()].map((digit) => Number(digit) + (this.draw() % 2 ? 20 : 0)),
  );
}
