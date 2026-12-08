import { Component } from '@angular/core';
import { Card, CardContent, CardHeader } from '@/components/ui/card/card';
import { Skeleton } from '@/components/ui/skeleton/skeleton';

@Component({
  selector: 'docs-skeleton-card-demo',
  imports: [Card, CardContent, CardHeader, Skeleton],
  template: `
    <div t0Card class="w-full max-w-xs">
      <div t0CardHeader>
        <div t0Skeleton class="h-4 w-2/3"></div>
        <div t0Skeleton class="h-4 w-1/2"></div>
      </div>
      <div t0CardContent>
        <div t0Skeleton class="aspect-video w-full"></div>
      </div>
    </div>
  `,
})
export class SkeletonCardDemo {}
