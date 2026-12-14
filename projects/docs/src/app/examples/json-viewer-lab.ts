import { Component } from '@angular/core';
import { JsonViewer } from '@/components/ui/json-viewer/json-viewer';

@Component({
  selector: 'docs-json-viewer-lab',
  imports: [JsonViewer],
  template: `
    <div class="grid w-full max-w-3xl gap-8 sm:grid-cols-2">
      <div t0JsonViewer aria-label="Every type" name="types" [value]="types"></div>
      <div t0JsonViewer aria-label="Closed" name="closed" defaultExpandedDepth="0" [value]="types"></div>
      <div t0JsonViewer aria-label="Long list" name="events" pageSize="3" [value]="events"></div>
      <div t0JsonViewer aria-label="Deep" name="deep" defaultExpandedDepth="9" [value]="deep"></div>
      <div t0JsonViewer aria-label="Long texts" name="texts" [value]="texts"></div>
      <div t0JsonViewer aria-label="One text" name="text" value="Only a string"></div>
      <div t0JsonViewer aria-label="Nothing yet" name="response" [value]="undefined"></div>
    </div>
  `,
})
export class JsonViewerLab {
  protected readonly types = {
    string: 'text',
    'a key with "quotes"': 'line one\nline two',
    integer: 42,
    float: -0.5,
    yes: true,
    no: false,
    nothing: null,
    date: new Date('2026-01-31T09:30:00Z'),
    object: { key: 'value' },
    list: [1, 2],
    emptyObject: {},
    emptyList: [],
  };
  protected readonly events = Array.from({ length: 8 }, (_, index) => ({ id: index + 1, type: 'page.view' }));
  protected readonly deep = { a: { b: { c: { d: [[['end']]] } } } };
  protected readonly texts = {
    sentence: 'A text that is longer than its row goes on in the next line, so it can be read without a tooltip.',
    token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9'.repeat(12),
  };
}
