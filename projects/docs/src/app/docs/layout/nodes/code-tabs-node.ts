import { Component, forwardRef, input } from '@angular/core';
import type { CodeTabsNode } from '../../content/types';
import { DocNodes } from './doc-nodes';

// Every tab in page order under its label, with no tab strip.
@Component({
  selector: 'docs-code-tabs-node',
  imports: [forwardRef(() => DocNodes)],
  host: { class: 'contents' },
  template: `
    @for (tab of node().tabs; track tab.value) {
      <section [attr.aria-label]="tab.label">
        <p><strong>{{ tab.label }}</strong></p>
        <div class="contents" [docsNodes]="tab.nodes"></div>
      </section>
    }
  `,
})
export class CodeTabsNodeView {
  readonly node = input.required<CodeTabsNode>();
}
