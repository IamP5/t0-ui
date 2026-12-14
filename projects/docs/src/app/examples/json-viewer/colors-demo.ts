import { Component } from '@angular/core';
import { JsonViewer } from '@/components/ui/json-viewer/json-viewer';

@Component({
  selector: 'docs-json-viewer-colors-demo',
  imports: [JsonViewer],
  template: `
    <div
      t0JsonViewer
      aria-label="Session"
      name="session"
      class="max-w-md **:data-[type=boolean]:text-violet-700 **:data-[type=number]:text-blue-700 **:data-[type=string]:text-emerald-700 dark:**:data-[type=boolean]:text-violet-300 dark:**:data-[type=number]:text-blue-300 dark:**:data-[type=string]:text-emerald-300"
      [value]="session"
    ></div>
  `,
})
export class JsonViewerColorsDemo {
  protected readonly session = { user: 'ada', active: true, requests: 1284, region: 'eu-west-1', expires: null };
}
