import { Component } from '@angular/core';
import { LucideGripVertical } from '@lucide/angular';
import { ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle } from '@/components/ui/image-compare/image-compare';

@Component({
  selector: 'docs-image-compare-handle-demo',
  imports: [ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle, LucideGripVertical],
  template: `
    <div t0ImageCompare [defaultValue]="50" class="aspect-video w-full max-w-lg">
      <img t0ImageCompareBefore class="grayscale" src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&auto=format&fit=crop&q=80" alt="The office in black and white" />
      <img t0ImageCompareAfter src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&auto=format&fit=crop&q=80" alt="The office in color" />
      <div t0ImageCompareHandle class="before:bg-amber-400" aria-label="Compare with a grip of your own">
        <svg lucideGripVertical />
      </div>
    </div>
  `,
})
export class ImageCompareHandleDemo {}
