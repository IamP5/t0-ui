import { Component } from '@angular/core';
import { Rating } from '@/components/ui/rating/rating';

@Component({
  selector: 'docs-rating-half-demo',
  imports: [Rating],
  template: `<div t0Rating [step]="0.5" [defaultValue]="3.5" aria-label="Rating"></div>`,
})
export class RatingHalfDemo {}
