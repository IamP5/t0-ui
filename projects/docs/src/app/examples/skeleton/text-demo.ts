import { Component } from '@angular/core';
import { Skeleton } from '@/components/ui/skeleton/skeleton';

@Component({
  selector: 'docs-skeleton-text-demo',
  imports: [Skeleton],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-2">
      <div t0Skeleton class="h-4 w-full"></div>
      <div t0Skeleton class="h-4 w-full"></div>
      <div t0Skeleton class="h-4 w-3/4"></div>
    </div>
  `,
})
export class SkeletonTextDemo {}
