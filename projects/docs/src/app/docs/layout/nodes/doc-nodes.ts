import { Component, input } from '@angular/core';
import type { DocNode } from '../../content/types';
import { CalloutNodeView } from './callout-node';
import { CodeNodeView } from './code-node';
import { CodeTabsNodeView } from './code-tabs-node';
import { HtmlNodeView } from './html-node';
import { PreviewNodeView } from './preview-node';
import { StepsNodeView } from './steps-node';
import { TableNodeView } from './table-node';

// The one renderer of a page body. Each node type has one case, and each case is the component
// of one file in this folder: its selector and its `node` input are the whole contract. A case
// that holds nodes of its own renders them with `<div class="contents" [docsNodes]="...">`
// and imports this class through `forwardRef`, because the two files import each other.
@Component({
  selector: '[docsNodes]',
  imports: [CalloutNodeView, CodeNodeView, CodeTabsNodeView, HtmlNodeView, PreviewNodeView, StepsNodeView, TableNodeView],
  template: `
    @for (node of nodes(); track $index) {
      @switch (node.type) {
        @case ('html') {
          <docs-html-node [node]="node" />
        }
        @case ('code') {
          <docs-code-node [node]="node" />
        }
        @case ('code-tabs') {
          <docs-code-tabs-node [node]="node" />
        }
        @case ('preview') {
          <docs-preview-node [node]="node" />
        }
        @case ('steps') {
          <docs-steps-node [node]="node" />
        }
        @case ('callout') {
          <docs-callout-node [node]="node" />
        }
        @case ('table') {
          <docs-table-node [node]="node" />
        }
        @default {
          {{ unknownNode(node) }}
        }
      }
    }
  `,
})
export class DocNodes {
  readonly nodes = input.required<readonly DocNode[]>({ alias: 'docsNodes' });

  /** Fails the build when a node type has no case above, and fails the page when the data holds a type the build did not know. */
  protected unknownNode(node: never): never {
    throw new Error(`The docs renderer has no case for the node ${JSON.stringify(node)}.`);
  }
}
