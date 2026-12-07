import { Component, forwardRef, input } from '@angular/core';
import type { StepsNode } from '../../content/types';
import { DocNodes } from './doc-nodes';
import { TrustedHtml } from './trusted-html';

// A numbered list. A step title is inline HTML from the content pipeline.
@Component({
  selector: 'docs-steps-node',
  imports: [forwardRef(() => DocNodes), TrustedHtml],
  host: { class: 'contents' },
  template: `
    <ol>
      @for (step of node().steps; track $index) {
        <li>
          <p><strong [docsTrustedHtml]="step.title"></strong></p>
          <div class="contents" [docsNodes]="step.nodes"></div>
        </li>
      }
    </ol>
  `,
})
export class StepsNodeView {
  readonly node = input.required<StepsNode>();
}
