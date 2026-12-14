import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { ScrollArea, ScrollAreaScrollbar } from '@/components/ui/scroll-area/scroll-area';

@Component({
  selector: 'docs-scroll-area-fade-demo',
  imports: [Badge, ScrollArea, ScrollAreaScrollbar],
  template: `
    <div class="flex w-full max-w-64 flex-col gap-4">
      <div t0ScrollArea fade label="Topics" class="whitespace-nowrap">
        <div class="flex w-max gap-2 pb-3">
          @for (topic of topics; track topic) {
            <span t0Badge variant="secondary">{{ topic }}</span>
          }
        </div>
        <div t0ScrollAreaScrollbar orientation="horizontal"></div>
      </div>
      <div class="rounded-md border">
        <div t0ScrollArea fade label="Releases" class="h-56">
          <div class="flex flex-col gap-3 p-4 text-sm">
            @for (release of releases; track release) {
              <div>{{ release }}</div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ScrollAreaFadeDemo {
  protected readonly topics = ['Design', 'Engineering', 'Research', 'Marketing', 'Support', 'Finance'];
  protected readonly releases = Array.from({ length: 24 }, (_, index) => 'v1.2.0-beta.' + (24 - index));
}
