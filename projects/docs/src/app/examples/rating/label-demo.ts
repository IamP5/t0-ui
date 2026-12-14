import { Component, signal } from '@angular/core';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Rating } from '@/components/ui/rating/rating';

const WORDS = ['Not rated', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'];

@Component({
  selector: 'docs-rating-label-demo',
  imports: [ActionSwap, ActionSwapItem, Rating],
  template: `
    <div class="flex items-center gap-3">
      <div t0Rating #rating="t0Rating" [(value)]="value" deselectable aria-label="Rating" [getValueLabel]="label"></div>
      <span
        t0ActionSwap
        stable
        aria-hidden="true"
        class="justify-items-start text-sm text-muted-foreground"
        [value]="words[rating.state().highlighted ?? rating.state().value ?? 0]!"
      >
        @for (word of words; track word) {
          <span t0ActionSwapItem [value]="word">{{ word }}</span>
        }
      </span>
    </div>
  `,
})
export class RatingLabelDemo {
  protected readonly words = WORDS;
  protected readonly value = signal<number | null>(4);
  protected readonly label = (value: number) => WORDS[value]!;
}
