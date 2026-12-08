import { Component } from '@angular/core';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from '@/components/ui/code-block/code-block';

const logs = Array.from(
  { length: 40 },
  (_, index) => '[' + String(index + 1).padStart(2, '0') + '] GET /api/chat 200 in ' + (12 + ((index * 7) % 40)) + 'ms',
).join('\n');

@Component({
  selector: 'docs-code-block-height-demo',
  imports: [CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle],
  template: `
    <div class="w-full max-w-md">
      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle>Logs</div>
          <div t0CodeBlockActions>
            <button t0CodeBlockCopyButton [value]="logs"></button>
          </div>
        </div>
        <pre t0CodeBlockContent class="max-h-48 scroll-fade-y" [code]="logs"></pre>
      </div>
    </div>
  `,
})
export class CodeBlockHeightDemo {
  protected readonly logs = logs;
}
