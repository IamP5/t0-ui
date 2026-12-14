import { Component } from '@angular/core';
import { ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle } from '@/components/ui/image-compare/image-compare';

@Component({
  selector: 'docs-image-compare-demo',
  imports: [ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle],
  template: `
    <div t0ImageCompare [defaultValue]="50" class="aspect-video w-full max-w-lg">
      <img t0ImageCompareBefore class="grayscale" src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&auto=format&fit=crop&q=80" alt="The office in black and white" />
      <img t0ImageCompareAfter src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&auto=format&fit=crop&q=80" alt="The office in color" />
      <div t0ImageCompareHandle aria-label="Compare black and white with color"></div>
    </div>
  `,
})
export class ImageCompareDemo {}
