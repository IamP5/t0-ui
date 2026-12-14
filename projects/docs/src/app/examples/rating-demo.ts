import { Component } from '@angular/core';
import { Rating } from '@/components/ui/rating/rating';

@Component({
  selector: 'docs-rating-demo',
  imports: [Rating],
  template: `<div t0Rating [defaultValue]="3" aria-label="Rating"></div>`,
})
export class RatingDemo {}
