import { Component, forwardRef, input } from '@angular/core';
import { CodeTabPanel, CodeTabs } from '../../code/code-tabs';
import type { CodeTabsNode } from '../../content/types';
import { DocNodes } from './doc-nodes';

// A tab strip over the nodes of each tab.
@Component({
  selector: 'docs-code-tabs-node',
  imports: [CodeTabPanel, CodeTabs, forwardRef(() => DocNodes)],
  host: { class: 'contents' },
  template: `
    <docs-code-tabs [tabs]="node().tabs" [label]="node().label">
      <ng-template docsCodeTabPanel let-tab>
        <div class="contents" [docsNodes]="tab.nodes"></div>
      </ng-template>
    </docs-code-tabs>
  `,
})
export class CodeTabsNodeView {
  readonly node = input.required<CodeTabsNode>();
}
