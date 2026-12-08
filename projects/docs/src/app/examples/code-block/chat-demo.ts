import { Component } from '@angular/core';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from '@/components/ui/code-block/code-block';
import { Message, MessageContent } from '@/components/ui/message/message';
import { HIGHLIGHT_TOKEN_CLASS } from '@/lib/highlighter';
import { highlightedCode } from '@/lib/use-highlighted-code';

const code = `import { streamText } from "ai"

export async function POST(request: Request) {
  const { messages } = await request.json()

  const result = streamText({
    model: "anthropic/claude-sonnet-4.5",
    messages,
  })

  return result.toUIMessageStreamResponse()
}`;

@Component({
  selector: 'docs-code-block-chat-demo',
  imports: [
    Bubble,
    BubbleContent,
    CodeBlock,
    CodeBlockActions,
    CodeBlockContent,
    CodeBlockCopyButton,
    CodeBlockHeader,
    CodeBlockLine,
    CodeBlockTitle,
    Message,
    MessageContent,
  ],
  template: `
    <div class="flex w-full max-w-md flex-col gap-4 text-sm">
      <div t0Message align="end">
        <div t0MessageContent>
          <div t0Bubble align="end" variant="muted">
            <div t0BubbleContent>How do I stream a response?</div>
          </div>
        </div>
      </div>
      <div t0Message>
        <div t0MessageContent class="gap-3">
          <p>Create a route handler that returns the stream:</p>
          <div t0CodeBlock>
            <div t0CodeBlockHeader>
              <div t0CodeBlockTitle>app/api/chat/route.ts</div>
              <div t0CodeBlockActions>
                <button t0CodeBlockCopyButton [value]="code"></button>
              </div>
            </div>
            <pre t0CodeBlockContent>@for (line of lines(); track $index) {<span t0CodeBlockLine>@for (token of line; track $index) {<span [class]="tokenClass" [style]="token.style">{{ token.content }}</span>}</span>}</pre>
          </div>
          <p>The client reads it with useChat.</p>
        </div>
      </div>
    </div>
  `,
})
export class CodeBlockChatDemo {
  protected readonly code = code;
  protected readonly tokenClass = HIGHLIGHT_TOKEN_CLASS;
  protected readonly lines = highlightedCode(
    () => code,
    () => 'ts',
  );
}
