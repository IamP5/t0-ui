import { Component } from '@angular/core';
import { JsonViewer } from '@/components/ui/json-viewer/json-viewer';

@Component({
  selector: 'docs-json-viewer-long-demo',
  imports: [JsonViewer],
  template: `<div t0JsonViewer aria-label="Readings" name="readings" pageSize="5" class="max-w-md" [value]="readings"></div>`,
})
export class JsonViewerLongDemo {
  protected readonly readings = Array.from({ length: 10_000 }, (_, index) => ({ minute: index, celsius: 20 + (index % 7) / 2 }));
}
