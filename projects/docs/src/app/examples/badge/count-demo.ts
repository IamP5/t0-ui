import { Component, signal } from '@angular/core';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-badge-count-demo',
  imports: [AnimatedCounter, Badge, Button],
  template: `
    <div class="flex flex-col items-center gap-4">
      <p aria-live="polite" class="flex items-center gap-2 text-sm font-medium">
        Cart
        <span
          t0Badge
          class="min-w-5 px-1 [--motion-pop-from:1.25]"
          [class.motion-pop]="popping()"
          (animationend)="popping.set(false)"
        >
          <span t0AnimatedCounter [value]="count()"></span>
        </span>
      </p>
      <div class="flex gap-2">
        <button t0Button variant="outline" size="sm" [disabled]="count() === 0" focusableWhenDisabled (action)="change(-1)">
          Remove one
        </button>
        <button t0Button variant="outline" size="sm" (action)="change(1)">Add one</button>
      </div>
    </div>
  `,
})
export class BadgeCountDemo {
  protected readonly count = signal(8);
  /** On from a change until the pop ends, so the next change plays it again. */
  protected readonly popping = signal(false);

  protected change(by: number): void {
    this.count.update((count) => count + by);
    this.popping.set(true);
  }
}
