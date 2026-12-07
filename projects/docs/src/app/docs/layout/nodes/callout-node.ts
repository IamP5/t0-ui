import { Component, forwardRef, input } from '@angular/core';
import type { CalloutNode } from '../../content/types';
import { DocNodes } from './doc-nodes';

// A bordered note. Every variant looks the same.
@Component({
  selector: 'docs-callout-node',
  imports: [forwardRef(() => DocNodes)],
  host: { class: 'contents' },
  template: `
    <aside role="note" class="my-6 rounded-lg border bg-muted/40 px-4 py-3" [attr.data-variant]="node().variant">
      @if (node().title; as title) {
        <p><strong>{{ title }}</strong></p>
      }
      <div class="contents" [docsNodes]="node().nodes"></div>
    </aside>
  `,
})
export class CalloutNodeView {
  readonly node = input.required<CalloutNode>();
}
