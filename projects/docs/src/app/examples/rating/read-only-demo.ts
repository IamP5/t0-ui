import { Component } from '@angular/core';
import { Rating } from '@/components/ui/rating/rating';

@Component({
  selector: 'docs-rating-read-only-demo',
  imports: [Rating],
  template: `
    <div class="flex items-center gap-2 text-sm">
      <div t0Rating size="sm" readOnly [value]="4.2" [getValueLabel]="label"></div>
      <span class="font-medium tabular-nums">4.2</span>
      <span class="text-muted-foreground">(128 reviews)</span>
    </div>
  `,
})
export class RatingReadOnlyDemo {
  protected readonly label = (value: number, max: number) => 'Rated ' + value + ' out of ' + max;
}
