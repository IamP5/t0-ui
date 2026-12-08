import { Component } from '@angular/core';
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker/marker';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-shimmer-marker-demo',
  imports: [Marker, MarkerContent, MarkerIcon, Spinner],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-4">
      <div t0Marker role="status">
        <span t0MarkerIcon><svg t0Spinner></svg></span>
        <span t0MarkerContent class="shimmer">Thinking...</span>
      </div>
      <div t0Marker variant="separator" role="status">
        <span t0MarkerContent class="shimmer">Reading 4 files</span>
      </div>
    </div>
  `,
})
export class ShimmerMarkerDemo {}
