import { Component } from '@angular/core';
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker/marker';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-marker-status-demo',
  imports: [Marker, MarkerContent, MarkerIcon, Spinner],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <div t0Marker role="status">
        <span t0MarkerIcon><svg t0Spinner /></span>
        <span t0MarkerContent>Compacting conversation</span>
      </div>
      <div t0Marker variant="separator" role="status">
        <span t0MarkerIcon><svg t0Spinner /></span>
        <span t0MarkerContent>Running tests</span>
      </div>
    </div>
  `,
})
export class MarkerStatusDemo {}
