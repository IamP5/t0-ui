import { Component } from '@angular/core';
import { Skeleton } from '@/components/ui/skeleton/skeleton';

@Component({
  selector: 'docs-skeleton-form-demo',
  imports: [Skeleton],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-7">
      <div class="flex flex-col gap-3">
        <div t0Skeleton class="h-4 w-20"></div>
        <div t0Skeleton class="h-8 w-full"></div>
      </div>
      <div class="flex flex-col gap-3">
        <div t0Skeleton class="h-4 w-24"></div>
        <div t0Skeleton class="h-8 w-full"></div>
      </div>
      <div t0Skeleton class="h-8 w-24"></div>
    </div>
  `,
})
export class SkeletonFormDemo {}
