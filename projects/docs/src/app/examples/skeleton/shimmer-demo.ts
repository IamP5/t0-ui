import { Component } from '@angular/core';
import { Skeleton } from '@/components/ui/skeleton/skeleton';

@Component({
  selector: 'docs-skeleton-shimmer-demo',
  imports: [Skeleton],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-4">
      <div class="flex items-center gap-4">
        <div t0Skeleton variant="shimmer" class="size-10 shrink-0 rounded-full"></div>
        <div class="grid gap-2">
          <div t0Skeleton variant="shimmer" class="h-4 w-[150px]"></div>
          <div t0Skeleton variant="shimmer" class="h-4 w-[100px]"></div>
        </div>
      </div>
      <div t0Skeleton variant="shimmer" class="aspect-video w-full"></div>
    </div>
  `,
})
export class SkeletonShimmerDemo {}
