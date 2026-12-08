import { Component } from '@angular/core';
import { Skeleton } from '@/components/ui/skeleton/skeleton';

@Component({
  selector: 'docs-skeleton-avatar-demo',
  imports: [Skeleton],
  template: `
    <div class="flex w-fit items-center gap-4">
      <div t0Skeleton class="size-10 shrink-0 rounded-full"></div>
      <div class="grid gap-2">
        <div t0Skeleton class="h-4 w-[150px]"></div>
        <div t0Skeleton class="h-4 w-[100px]"></div>
      </div>
    </div>
  `,
})
export class SkeletonAvatarDemo {}
