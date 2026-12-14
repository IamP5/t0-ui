import { Component } from '@angular/core';
import { Rating } from '@/components/ui/rating/rating';

@Component({
  selector: 'docs-rating-demo',
  imports: [Rating],
  template: `
    <div class="flex flex-col items-center gap-2 text-sm">
      <p id="rating-demo-question" class="font-medium">How was your stay?</p>
      <div t0Rating size="lg" [defaultValue]="4" aria-labelledby="rating-demo-question"></div>
      <p class="text-muted-foreground">Other guests see your score.</p>
    </div>
  `,
})
export class RatingDemo {}
