import { Component } from '@angular/core';
import { ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle } from '@/components/ui/image-compare/image-compare';

@Component({
  selector: 'docs-image-compare-vertical-demo',
  imports: [ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle],
  template: `
    <div t0ImageCompare orientation="vertical" [defaultValue]="50" class="aspect-video w-full max-w-lg">
      <img t0ImageCompareBefore class="grayscale" src="https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=900&auto=format&fit=crop&q=80" alt="The meeting room in black and white" />
      <img t0ImageCompareAfter src="https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=900&auto=format&fit=crop&q=80" alt="The meeting room in color" />
      <div t0ImageCompareHandle aria-label="Compare the meeting room from top to bottom"></div>
    </div>
  `,
})
export class ImageCompareVerticalDemo {}
