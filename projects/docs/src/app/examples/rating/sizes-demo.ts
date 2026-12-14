import { Component } from '@angular/core';
import { Rating } from '@/components/ui/rating/rating';

@Component({
  selector: 'docs-rating-sizes-demo',
  imports: [Rating],
  template: `
    <div class="flex flex-col items-center gap-4">
      <div t0Rating size="sm" [defaultValue]="3" aria-label="Small rating"></div>
      <div t0Rating [defaultValue]="3" aria-label="Default rating"></div>
      <div t0Rating size="lg" [defaultValue]="3" aria-label="Large rating"></div>
    </div>
  `,
})
export class RatingSizesDemo {}
