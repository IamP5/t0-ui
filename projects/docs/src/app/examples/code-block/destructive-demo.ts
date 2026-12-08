import { Component } from '@angular/core';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from '@/components/ui/code-block/code-block';

const error = `TypeError: Cannot read properties of undefined (reading 'map')
    at MessageList (components/message-list.tsx:18:22)
    at renderWithHooks (react-dom.development.js:16305:18)`;

@Component({
  selector: 'docs-code-block-destructive-demo',
  imports: [CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle],
  template: `
    <div class="w-full max-w-md">
      <div t0CodeBlock variant="destructive">
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle>Error</div>
          <div t0CodeBlockActions>
            <button t0CodeBlockCopyButton [value]="error"></button>
          </div>
        </div>
        <pre t0CodeBlockContent wrap [code]="error"></pre>
      </div>
    </div>
  `,
})
export class CodeBlockDestructiveDemo {
  protected readonly error = error;
}
