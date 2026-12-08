import { Component } from '@angular/core';
import { Marker, MarkerContent } from '@/components/ui/marker/marker';

@Component({
  selector: 'docs-marker-separator-demo',
  imports: [Marker, MarkerContent],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <div t0Marker variant="separator">
        <span t0MarkerContent>Today</span>
      </div>
      <div t0Marker variant="separator">
        <span t0MarkerContent>Worked for 42s</span>
      </div>
      <div t0Marker variant="separator">
        <span t0MarkerContent>Conversation compacted</span>
      </div>
    </div>
  `,
})
export class MarkerSeparatorDemo {}
