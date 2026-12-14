import { Component, signal } from '@angular/core';
import { LucideHeart, LucideStar } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Rating } from '@/components/ui/rating/rating';

@Component({
  selector: 'docs-rating-lab',
  imports: [Button, Field, FieldError, FieldLabel, LucideHeart, LucideStar, Rating],
  template: `
    <div class="flex flex-col items-start gap-6">
      @for (size of sizes; track size) {
        <div class="flex flex-wrap items-center gap-8">
          <div t0Rating [size]="size" [defaultValue]="3" [attr.aria-label]="'Whole ' + size"></div>
          <div t0Rating [size]="size" [step]="0.5" [defaultValue]="2.5" [attr.aria-label]="'Half ' + size"></div>
          <div t0Rating [size]="size" readOnly [value]="4.2" [getValueLabel]="average"></div>
        </div>
      }

      <div class="flex flex-wrap items-center gap-8">
        <div t0Rating aria-label="Nothing picked"></div>
        <div t0Rating [defaultValue]="2" disabled aria-label="Locked"></div>
        <div t0Rating [defaultValue]="1" deselectable loop aria-label="Can be cleared"></div>
        <div t0Rating [defaultValue]="2" [previewOnHover]="false" aria-label="Without a preview"></div>
      </div>

      <div class="flex flex-wrap items-center gap-8">
        <div t0Rating [max]="10" size="sm" [defaultValue]="6" aria-label="Ten stars"></div>
        <div t0Rating [defaultValue]="3" class="text-amber-500" aria-label="In amber"></div>
        <div t0Rating [step]="0.5" [defaultValue]="3.5" class="text-destructive" aria-label="Hearts">
          <ng-template><svg lucideHeart /></ng-template>
        </div>
        <div t0Rating [defaultValue]="3" aria-label="Own icon size">
          <ng-template><svg lucideStar class="size-8" /></ng-template>
        </div>
      </div>

      <div dir="rtl" class="flex flex-wrap items-center gap-8">
        <div t0Rating [step]="0.5" [defaultValue]="2.5" aria-label="Right to left"></div>
      </div>

      <div t0Field [invalid]="true" class="w-72">
        <label t0FieldLabel>Service in an invalid field</label>
        <div t0Rating required name="service"></div>
        <p t0FieldError>Pick a score.</p>
      </div>

      <div t0Field class="w-72">
        <label t0FieldLabel>Average in a field</label>
        <div t0Rating readOnly [value]="4.2" [getValueLabel]="average"></div>
      </div>

      <div class="flex flex-wrap items-center gap-4">
        <div t0Rating [(value)]="score" aria-label="Controlled"></div>
        <button t0Button size="sm" variant="outline" (action)="score.set(5)">Set five</button>
        <span class="text-sm text-muted-foreground">Score: {{ score() ?? 'none' }}</span>
      </div>
    </div>
  `,
})
export class RatingLab {
  protected readonly sizes = ['sm', 'default', 'lg'] as const;
  protected readonly score = signal<number | null>(2);
  protected readonly average = (value: number, max: number) => `Rated ${value} out of ${max}`;
}
