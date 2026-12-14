import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle } from '@/components/ui/image-compare/image-compare';

@Component({
  selector: 'docs-image-compare-controlled-demo',
  imports: [Button, ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-4">
      <div t0ImageCompare [(value)]="position" class="aspect-video w-full">
        <img t0ImageCompareBefore class="grayscale" src="https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=900&auto=format&fit=crop&q=80" alt="The meeting room in black and white" />
        <img t0ImageCompareAfter src="https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=900&auto=format&fit=crop&q=80" alt="The meeting room in color" />
        <div t0ImageCompareHandle aria-label="Compare the meeting room"></div>
      </div>
      <div class="flex items-center gap-2">
        <button t0Button variant="outline" size="sm" (click)="position.set(100)">Show before</button>
        <button t0Button variant="outline" size="sm" (click)="position.set(0)">Show after</button>
        <span class="ms-auto text-sm text-muted-foreground tabular-nums">{{ position() }}% before</span>
      </div>
    </div>
  `,
})
export class ImageCompareControlledDemo {
  protected readonly position = signal<number | number[]>(50);
}
