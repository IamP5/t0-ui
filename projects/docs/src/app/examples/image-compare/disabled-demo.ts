import { Component } from '@angular/core';
import { ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle } from '@/components/ui/image-compare/image-compare';

@Component({
  selector: 'docs-image-compare-disabled-demo',
  imports: [ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle],
  template: `
    <div t0ImageCompare [defaultValue]="80" disabled class="aspect-video w-full max-w-lg">
      <img t0ImageCompareBefore class="grayscale" src="https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=900&auto=format&fit=crop&q=80" alt="The lounge in black and white" />
      <img t0ImageCompareAfter src="https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=900&auto=format&fit=crop&q=80" alt="The lounge in color" />
      <div t0ImageCompareHandle aria-label="Compare the lounge, disabled"></div>
    </div>
  `,
})
export class ImageCompareDisabledDemo {}
