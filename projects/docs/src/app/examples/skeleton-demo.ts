import { Component } from '@angular/core';
import { Skeleton } from '@/components/ui/skeleton/skeleton';

@Component({
  selector: 'docs-skeleton-demo',
  imports: [Skeleton],
  template: `
    <div class="flex items-center gap-4">
      <div t0Skeleton class="h-12 w-12 rounded-full"></div>
      <div class="space-y-2">
        <div t0Skeleton class="h-4 w-[250px]"></div>
        <div t0Skeleton class="h-4 w-[200px]"></div>
      </div>
    </div>
  `,
})
export class SkeletonDemo {}
