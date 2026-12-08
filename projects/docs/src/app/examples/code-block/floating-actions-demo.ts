import { Component } from '@angular/core';
import { CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton } from '@/components/ui/code-block/code-block';

const output = `$ pnpm add ai @ai-sdk/react zod
Progress: resolved 412, reused 398, downloaded 14, added 14, done
dependencies:
+ @ai-sdk/react 3.0.12
+ ai 6.0.12
+ zod 4.1.12
Done in 2.8s using pnpm v10.18.0`;

@Component({
  selector: 'docs-code-block-floating-actions-demo',
  imports: [CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton],
  template: `
    <div class="w-full max-w-md">
      <div t0CodeBlock>
        <div t0CodeBlockActions>
          <button t0CodeBlockCopyButton [value]="output"></button>
        </div>
        <pre t0CodeBlockContent [code]="output"></pre>
      </div>
    </div>
  `,
})
export class CodeBlockFloatingActionsDemo {
  protected readonly output = output;
}
