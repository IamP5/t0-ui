import { Component } from '@angular/core';
import { Card, CardContent, CardHeader } from '@/components/ui/card/card';
import { Skeleton } from '@/components/ui/skeleton/skeleton';

@Component({
  selector: 't0-loading-card',
  imports: [Card, CardContent, CardHeader, Skeleton],
  template: `
    <div t0Card aria-busy="true">
      <div t0CardHeader>
        <div t0Skeleton class="h-5 w-32"></div>
        <div t0Skeleton class="h-4 w-48"></div>
      </div>
      <div t0CardContent class="flex flex-col gap-4">
        <div t0Skeleton class="h-32 w-full rounded-lg"></div>
        <div class="flex flex-col gap-2">
          <div t0Skeleton class="h-4 w-full"></div>
          <div t0Skeleton class="h-4 w-3/4"></div>
          <div t0Skeleton class="h-4 w-1/2"></div>
        </div>
        <div class="flex gap-2">
          <div t0Skeleton class="h-9 flex-1 rounded-md"></div>
          <div t0Skeleton class="h-9 flex-1 rounded-md"></div>
        </div>
      </div>
    </div>
  `,
})
export class LoadingCard {}
