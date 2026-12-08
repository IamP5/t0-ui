import { Component } from '@angular/core';
import { Skeleton } from '@/components/ui/skeleton/skeleton';

@Component({
  selector: 'docs-skeleton-table-demo',
  imports: [Skeleton],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-2">
      @for (row of rows; track row) {
        <div class="flex gap-4">
          <div t0Skeleton class="h-4 flex-1"></div>
          <div t0Skeleton class="h-4 w-24"></div>
          <div t0Skeleton class="h-4 w-20"></div>
        </div>
      }
    </div>
  `,
})
export class SkeletonTableDemo {
  protected readonly rows = [0, 1, 2, 3, 4];
}
