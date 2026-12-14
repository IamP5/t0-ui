import { Component } from '@angular/core';
import { LucideHeart } from '@lucide/angular';
import { Rating } from '@/components/ui/rating/rating';

@Component({
  selector: 'docs-rating-icon-demo',
  imports: [LucideHeart, Rating],
  template: `
    <div t0Rating [defaultValue]="4" aria-label="How much did you like it?" class="text-destructive">
      <ng-template><svg lucideHeart /></ng-template>
    </div>
  `,
})
export class RatingIconDemo {}
