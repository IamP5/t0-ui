import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle } from '@/components/ui/image-compare/image-compare';

@Component({
  selector: 'docs-image-compare-lab',
  imports: [Field, FieldDescription, FieldLabel, ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle],
  template: `
    <div class="flex flex-wrap items-start gap-4">
      <div t0ImageCompare [defaultValue]="0" class="aspect-video w-60">
        <img t0ImageCompareBefore class="grayscale" [src]="photo" alt="At the start before" />
        <img t0ImageCompareAfter [src]="photo" alt="At the start after" />
        <div t0ImageCompareHandle aria-label="At the start"></div>
      </div>
      <div t0ImageCompare [defaultValue]="100" class="aspect-video w-60">
        <img t0ImageCompareBefore class="grayscale" [src]="photo" alt="At the end before" />
        <img t0ImageCompareAfter [src]="photo" alt="At the end after" />
        <div t0ImageCompareHandle aria-label="At the end"></div>
      </div>
      <div t0ImageCompare orientation="vertical" [defaultValue]="0" class="aspect-video w-60">
        <img t0ImageCompareBefore class="grayscale" [src]="photo" alt="Vertical at the bottom before" />
        <img t0ImageCompareAfter [src]="photo" alt="Vertical at the bottom after" />
        <div t0ImageCompareHandle aria-label="Vertical at the bottom"></div>
      </div>
      <div t0ImageCompare orientation="vertical" [defaultValue]="70" class="aspect-video w-60">
        <img t0ImageCompareBefore class="grayscale" [src]="photo" alt="Vertical at 70 before" />
        <img t0ImageCompareAfter [src]="photo" alt="Vertical at 70 after" />
        <div t0ImageCompareHandle aria-label="Vertical at 70"></div>
      </div>
      <div t0ImageCompare [defaultValue]="30" class="aspect-video w-60" dir="rtl">
        <img t0ImageCompareBefore class="grayscale" [src]="photo" alt="Right to left before" />
        <img t0ImageCompareAfter [src]="photo" alt="Right to left after" />
        <div t0ImageCompareHandle aria-label="Right to left"></div>
      </div>
      <div t0ImageCompare [defaultValue]="25" [step]="25" class="aspect-video w-60">
        <img t0ImageCompareBefore class="grayscale" [src]="photo" alt="Steps of a quarter before" />
        <img t0ImageCompareAfter [src]="photo" alt="Steps of a quarter after" />
        <div t0ImageCompareHandle aria-label="Steps of a quarter"></div>
      </div>
      <div t0ImageCompare thumbAlignment="edge" [defaultValue]="80" class="aspect-video w-60">
        <img t0ImageCompareBefore class="grayscale" [src]="photo" alt="Inside the edges before" />
        <img t0ImageCompareAfter [src]="photo" alt="Inside the edges after" />
        <div t0ImageCompareHandle aria-label="Inside the edges"></div>
      </div>
      <div t0ImageCompare [defaultValue]="60" readOnly class="aspect-video w-60">
        <img t0ImageCompareBefore class="grayscale" [src]="photo" alt="Read-only before" />
        <img t0ImageCompareAfter [src]="photo" alt="Read-only after" />
        <div t0ImageCompareHandle aria-label="Read-only"></div>
      </div>
      <div t0ImageCompare [defaultValue]="60" disabled class="aspect-video w-60">
        <img t0ImageCompareBefore class="grayscale" [src]="photo" alt="Disabled before" />
        <img t0ImageCompareAfter [src]="photo" alt="Disabled after" />
        <div t0ImageCompareHandle aria-label="Disabled"></div>
      </div>
      <div t0ImageCompare [defaultValue]="50" class="aspect-square w-40 rounded-none">
        <img t0ImageCompareBefore class="grayscale" [src]="photo" alt="Square corners before" />
        <img t0ImageCompareAfter [src]="photo" alt="Square corners after" />
        <div t0ImageCompareHandle aria-label="Square corners"></div>
      </div>
      <div t0ImageCompare [defaultValue]="50" class="w-60">
        <img t0ImageCompareBefore class="grayscale" [src]="photo" alt="Height of the image before" />
        <img t0ImageCompareAfter [src]="photo" alt="Height of the image after" />
        <div t0ImageCompareHandle aria-label="Height of the image"></div>
      </div>
      <div t0Field class="w-60">
        <label t0FieldLabel>Position in a field</label>
        <div t0ImageCompare name="position" [defaultValue]="50" class="aspect-video w-full">
          <img t0ImageCompareBefore class="grayscale" [src]="photo" alt="Field before" />
          <img t0ImageCompareAfter [src]="photo" alt="Field after" />
          <div t0ImageCompareHandle></div>
        </div>
        <p t0FieldDescription>The form gets the number.</p>
      </div>
    </div>
  `,
})
export class ImageCompareLab {
  protected readonly photo = 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&auto=format&fit=crop&q=80';
}
