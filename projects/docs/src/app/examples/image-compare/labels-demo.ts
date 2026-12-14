import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle } from '@/components/ui/image-compare/image-compare';

@Component({
  selector: 'docs-image-compare-labels-demo',
  imports: [Badge, ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle],
  template: `
    <div t0ImageCompare [defaultValue]="50" class="aspect-video w-full max-w-lg">
      <div t0ImageCompareBefore>
        <img class="size-full object-cover grayscale" src="https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=900&auto=format&fit=crop&q=80" alt="The lounge in black and white" />
        <span t0Badge variant="outline" class="absolute bg-background px-2 start-3 bottom-3">Before</span>
      </div>
      <div t0ImageCompareAfter>
        <img class="size-full object-cover" src="https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=900&auto=format&fit=crop&q=80" alt="The lounge in color" />
        <span t0Badge variant="outline" class="absolute bg-background px-2 end-3 bottom-3">After</span>
      </div>
      <div t0ImageCompareHandle aria-label="Compare the lounge before and after"></div>
    </div>
  `,
})
export class ImageCompareLabelsDemo {}
