import { Component } from '@angular/core';
import { Marker, MarkerContent } from '@/components/ui/marker/marker';

@Component({
  selector: 'docs-marker-variants-demo',
  imports: [Marker, MarkerContent],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <div t0Marker>
        <span t0MarkerContent>A default marker for inline notes.</span>
      </div>
      <div t0Marker variant="separator">
        <span t0MarkerContent>A separator marker</span>
      </div>
      <div t0Marker variant="border">
        <span t0MarkerContent>A border marker for row boundaries.</span>
      </div>
    </div>
  `,
})
export class MarkerVariantsDemo {}
