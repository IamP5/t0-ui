import { Component } from '@angular/core';
import { CodeBlock, CodeBlockContent } from '@/components/ui/code-block/code-block';

const output = `Error: The model "anthropic/claude-sonnet-4.5" returned an error: Request too large. The prompt is 212,431 tokens and the context window is 200,000 tokens. Remove some messages or summarize the conversation and try again.`;

@Component({
  selector: 'docs-code-block-wrap-demo',
  imports: [CodeBlock, CodeBlockContent],
  template: `
    <div class="flex w-full max-w-md flex-col gap-4">
      <div t0CodeBlock>
        <pre t0CodeBlockContent [code]="output"></pre>
      </div>
      <div t0CodeBlock>
        <pre t0CodeBlockContent wrap [code]="output"></pre>
      </div>
    </div>
  `,
})
export class CodeBlockWrapDemo {
  protected readonly output = output;
}
