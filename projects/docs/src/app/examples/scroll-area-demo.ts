import { Component } from '@angular/core';
import { ScrollArea } from '@/components/ui/scroll-area/scroll-area';
import { Separator } from '@/components/ui/separator/separator';

@Component({
  selector: 'docs-scroll-area-demo',
  imports: [ScrollArea, Separator],
  template: `
    <div t0ScrollArea label="Tags" class="h-72 w-48 rounded-md border">
      <div class="p-4">
        <h4 class="mb-4 text-sm leading-none font-medium">Tags</h4>
        @for (tag of tags; track tag) {
          <div class="text-sm">{{ tag }}</div>
          <div t0Separator class="my-2"></div>
        }
      </div>
    </div>
  `,
})
export class ScrollAreaDemo {
  protected readonly tags = Array.from({ length: 50 }, (_, index) => 'v1.2.0-beta.' + (50 - index));
}
