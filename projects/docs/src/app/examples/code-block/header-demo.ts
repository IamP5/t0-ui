import { Component } from '@angular/core';
import { LucideTerminal } from '@lucide/angular';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from '@/components/ui/code-block/code-block';

const command = 'pnpm add ai @ai-sdk/react zod';

const output = `$ pnpm add ai @ai-sdk/react zod
Packages: +14
Progress: resolved 412, reused 398, downloaded 14, added 14, done
Done in 2.8s using pnpm v10.18.0`;

@Component({
  selector: 'docs-code-block-header-demo',
  imports: [CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle, LucideTerminal],
  template: `
    <div class="w-full max-w-md">
      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle><svg lucideTerminal />Terminal</div>
          <div t0CodeBlockActions>
            <button t0CodeBlockCopyButton [value]="command"></button>
          </div>
        </div>
        <pre t0CodeBlockContent [code]="output"></pre>
      </div>
    </div>
  `,
})
export class CodeBlockHeaderDemo {
  protected readonly command = command;
  protected readonly output = output;
}
