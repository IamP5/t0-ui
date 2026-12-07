import { Component } from '@angular/core';
import { Card, CardContent } from '@/components/ui/card/card';
import { Skeleton } from '@/components/ui/skeleton/skeleton';

@Component({
  selector: 't0-skeleton-loading',
  imports: [Card, CardContent, Skeleton],
  template: `
    <div t0Card aria-busy="true">
      <div t0CardContent class="flex flex-col gap-4">
        <div class="flex items-center gap-3">
          <div t0Skeleton class="size-10 rounded-full"></div>
          <div class="flex flex-1 flex-col gap-2">
            <div t0Skeleton class="h-4 w-3/4"></div>
            <div t0Skeleton class="h-3 w-1/2"></div>
          </div>
        </div>
        <div class="flex flex-col gap-2">
          <div t0Skeleton class="h-3 w-full"></div>
          <div t0Skeleton class="h-3 w-full"></div>
          <div t0Skeleton class="h-3 w-4/5"></div>
        </div>
        <div class="flex gap-2">
          <div t0Skeleton class="h-8 w-20"></div>
          <div t0Skeleton class="h-8 w-20"></div>
        </div>
      </div>
    </div>
  `,
})
export class SkeletonLoading {}
