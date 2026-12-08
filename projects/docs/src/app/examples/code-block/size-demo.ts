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

const output = `$ pnpm add ai @ai-sdk/react zod
Progress: resolved 412, reused 398, downloaded 14, added 14, done
Done in 2.8s using pnpm v10.18.0`;

@Component({
  selector: 'docs-code-block-size-demo',
  imports: [CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle, LucideTerminal],
  template: `
    <div class="flex w-full max-w-md flex-col gap-4">
      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle><svg lucideTerminal />Terminal</div>
          <div t0CodeBlockActions>
            <button t0CodeBlockCopyButton aria-label="Copy the default output" [value]="output"></button>
          </div>
        </div>
        <pre t0CodeBlockContent wrap [code]="output"></pre>
      </div>
      <div t0CodeBlock size="sm">
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle><svg lucideTerminal />Terminal</div>
          <div t0CodeBlockActions>
            <button t0CodeBlockCopyButton aria-label="Copy the small output" [value]="output"></button>
          </div>
        </div>
        <pre t0CodeBlockContent wrap [code]="output"></pre>
      </div>
    </div>
  `,
})
export class CodeBlockSizeDemo {
  protected readonly output = output;
}
