import { Component } from '@angular/core';
import { LucideFileCode } from '@lucide/angular';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from '@/components/ui/code-block/code-block';
import { HIGHLIGHT_TOKEN_CLASS } from '@/lib/highlighter';
import { highlightedCode } from '@/lib/use-highlighted-code';

const code = `import { streamText } from "ai"

export async function POST(request: Request) {
  const { messages } = await request.json()
  const result = streamText({ model: "anthropic/claude-sonnet-4.5", messages })

  return result.toUIMessageStreamResponse()
}`;

@Component({
  selector: 'docs-code-block-typeset-demo',
  imports: [
    CodeBlock,
    CodeBlockActions,
    CodeBlockContent,
    CodeBlockCopyButton,
    CodeBlockHeader,
    CodeBlockLine,
    CodeBlockTitle,
    LucideFileCode,
  ],
  template: `
    <div class="typeset w-full max-w-md">
      <h3>Stream a response</h3>
      <p>Create a route handler that calls <code>streamText</code> and returns the stream to the client.</p>
      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle><svg lucideFileCode />app/api/chat/route.ts</div>
          <div t0CodeBlockActions>
            <button t0CodeBlockCopyButton [value]="code"></button>
          </div>
        </div>
        <pre t0CodeBlockContent lineNumbers>@for (line of lines(); track $index) {<span t0CodeBlockLine>@for (token of line; track $index) {<span [class]="tokenClass" [style]="token.style">{{ token.content }}</span>}</span>}</pre>
      </div>
      <p>The <code>useChat</code> hook reads the stream on the client and renders the answer while it is written.</p>
    </div>
  `,
})
export class CodeBlockTypesetDemo {
  protected readonly code = code;
  protected readonly tokenClass = HIGHLIGHT_TOKEN_CLASS;
  protected readonly lines = highlightedCode(
    () => code,
    () => 'ts',
  );
}
