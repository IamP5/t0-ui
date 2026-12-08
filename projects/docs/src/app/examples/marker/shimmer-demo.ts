import { Component } from '@angular/core';
import { Marker, MarkerContent } from '@/components/ui/marker/marker';

@Component({
  selector: 'docs-marker-shimmer-demo',
  imports: [Marker, MarkerContent],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <div t0Marker role="status">
        <span t0MarkerContent class="shimmer">Thinking...</span>
      </div>
      <div t0Marker variant="separator" role="status">
        <span t0MarkerContent class="shimmer">Reading 4 files</span>
      </div>
    </div>
  `,
})
export class MarkerShimmerDemo {}
