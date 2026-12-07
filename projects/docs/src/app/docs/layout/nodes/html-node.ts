import { Component, input } from '@angular/core';
import type { HtmlNode } from '../../content/types';
import { TrustedHtml } from './trusted-html';

// Prose as the content pipeline rendered it. The typeset styles of the page body draw it.
@Component({
  selector: 'docs-html-node',
  imports: [TrustedHtml],
  host: { class: 'contents' },
  template: `<div class="contents" [docsTrustedHtml]="node().html"></div>`,
})
export class HtmlNodeView {
  readonly node = input.required<HtmlNode>();
}
