import { Component } from '@angular/core';
import { Separator } from '@/components/ui/separator/separator';

@Component({
  selector: 'docs-separator-lab',
  imports: [Separator],
  template: `
    <div class="flex max-w-sm flex-col gap-6 text-sm">
      <div class="flex flex-col gap-2">
        <span>Horizontal, above</span>
        <div t0Separator></div>
        <span>Horizontal, below</span>
      </div>
      <div class="flex h-5 items-center gap-4">
        <span>Blog</span>
        <div t0Separator orientation="vertical"></div>
        <span>Docs</span>
        <div t0Separator orientation="vertical"></div>
        <span>Source</span>
      </div>
      <div class="flex items-center gap-4">
        <div class="flex flex-col gap-1">
          <span class="font-medium">24</span>
          <span class="text-muted-foreground">Projects</span>
        </div>
        <div t0Separator orientation="vertical"></div>
        <div class="flex flex-col gap-1">
          <span class="font-medium">1,280</span>
          <span class="text-muted-foreground">Followers</span>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <div t0Separator decorative class="flex-1"></div>
        <span class="text-muted-foreground">decorative</span>
        <div t0Separator decorative class="flex-1"></div>
      </div>
      <div class="flex flex-col gap-2">
        <span>On an hr element</span>
        <hr t0Separator class="border-0" />
        <span>With a user class</span>
        <div t0Separator class="bg-primary"></div>
      </div>
    </div>
  `,
})
export class SeparatorLab {}
