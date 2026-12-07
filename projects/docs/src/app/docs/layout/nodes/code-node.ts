import { Component, input } from '@angular/core';
import { CodeCommand } from '../../code/code-command';
import { CodeFigure } from '../../code/code-figure';
import { ComponentSource } from '../../code/component-source';
import type { CodeNode } from '../../content/types';

// One block of code, drawn by the part of the code system its data asks for: a command for each
// package manager, the source of a file, or a plain figure.
@Component({
  selector: 'docs-code-node',
  imports: [CodeCommand, CodeFigure, ComponentSource],
  host: { class: 'contents' },
  template: `
    @let block = node();
    @if (block.commands; as commands) {
      <figure [docsCodeCommand]="commands" [label]="block.label"></figure>
    } @else if (block.collapsed || block.maxLines !== null) {
      <docs-component-source
        [code]="block.code"
        [title]="block.title"
        [label]="block.label"
        [lineNumbers]="block.lineNumbers"
        [highlight]="block.highlight"
        [maxLines]="block.maxLines"
        [collapsible]="block.collapsed"
      />
    } @else {
      <figure
        [docsCodeFigure]="block.code"
        [title]="block.title"
        [label]="block.label"
        [lineNumbers]="block.lineNumbers"
        [highlight]="block.highlight"
      ></figure>
    }
  `,
})
export class CodeNodeView {
  readonly node = input.required<CodeNode>();
}
