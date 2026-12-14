import { Component } from '@angular/core';
import { Card, CardContent, CardHeader } from '@/components/ui/card/card';
import { Skeleton } from '@/components/ui/skeleton/skeleton';

@Component({
  selector: 'docs-skeleton-lab',
  imports: [Card, CardContent, CardHeader, Skeleton],
  template: `
    <div class="flex max-w-sm flex-col gap-8 text-sm">
      <div class="flex flex-col gap-2">
        <span>Avatar and two lines</span>
        <div class="flex items-center gap-4">
          <div t0Skeleton class="size-10 shrink-0 rounded-full"></div>
          <div class="grid flex-1 gap-2">
            <div t0Skeleton class="h-4 w-[150px]"></div>
            <div t0Skeleton class="h-4 w-[100px]"></div>
          </div>
        </div>
      </div>
      <div class="flex flex-col gap-2">
        <span>Inside a card</span>
        <div t0Card class="w-full max-w-xs">
          <div t0CardHeader>
            <div t0Skeleton class="h-4 w-2/3"></div>
            <div t0Skeleton class="h-4 w-1/2"></div>
          </div>
          <div t0CardContent>
            <div t0Skeleton class="aspect-video w-full"></div>
          </div>
        </div>
      </div>
      <div class="flex flex-col gap-2">
        <span>Lines of text</span>
        <div class="flex flex-col gap-2">
          <div t0Skeleton class="h-4 w-2/3"></div>
          <div t0Skeleton class="h-4 w-full"></div>
          <div t0Skeleton class="h-4 w-full"></div>
        </div>
      </div>
      <div class="flex flex-col gap-2">
        <span>On a span, inside a sentence</span>
        <p>Signed in as <span t0Skeleton class="inline-block h-4 w-24 align-middle"></span></p>
      </div>
      <div class="flex flex-col gap-2">
        <span>With a user class</span>
        <div class="flex items-center gap-4">
          <div t0Skeleton class="size-12 rounded-none"></div>
          <div t0Skeleton class="h-4 w-32 bg-primary/10"></div>
          <div t0Skeleton class="h-4 w-32 animate-none"></div>
        </div>
      </div>
      <div class="flex flex-col gap-2">
        <span>With a shimmer</span>
        <div class="flex items-center gap-4">
          <div t0Skeleton variant="shimmer" class="size-12 shrink-0 rounded-full"></div>
          <div t0Skeleton variant="shimmer" class="h-4 w-32"></div>
          <div t0Skeleton variant="shimmer" class="h-4 w-32 bg-primary/10"></div>
        </div>
        <div t0Skeleton variant="shimmer" class="aspect-video w-full"></div>
      </div>
      <div class="flex flex-col gap-2">
        <span>A region that says it is loading</span>
        <div role="status" aria-busy="true" aria-label="Loading comments" class="flex flex-col gap-2">
          <div t0Skeleton class="h-4 w-full"></div>
          <div t0Skeleton class="h-4 w-3/4"></div>
        </div>
      </div>
    </div>
  `,
})
export class SkeletonLab {}
