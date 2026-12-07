import { Component, signal } from '@angular/core';
import { LucideDownload, LucideFileCode, LucideTextWrap } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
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

  const result = streamText({
    model: "anthropic/claude-sonnet-4.5",
    system: "You are a helpful assistant. Answer in one short paragraph.",
    messages,
  })

  return result.toUIMessageStreamResponse()
}`;

function download(value: string, filename: string) {
  const url = URL.createObjectURL(new Blob([value], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

@Component({
  selector: 'docs-code-block-demo',
  imports: [
    Button,
    CodeBlock,
    CodeBlockActions,
    CodeBlockContent,
    CodeBlockCopyButton,
    CodeBlockHeader,
    CodeBlockLine,
    CodeBlockTitle,
    LucideDownload,
    LucideFileCode,
    LucideTextWrap,
  ],
  template: `
    <div class="w-full max-w-lg">
      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle><svg lucideFileCode />app/api/chat/route.ts</div>
          <div t0CodeBlockActions>
            <button
              t0Button
              variant="ghost"
              size="icon-xs"
              aria-label="Wrap lines"
              [attr.aria-pressed]="wrap()"
              class="aria-pressed:text-foreground"
              (action)="wrap.set(!wrap())"
            >
              <svg lucideTextWrap />
            </button>
            <button t0Button variant="ghost" size="icon-xs" aria-label="Download" (action)="download()">
              <svg lucideDownload />
            </button>
            <button t0CodeBlockCopyButton [value]="code"></button>
          </div>
        </div>
        <pre t0CodeBlockContent [wrap]="wrap()" lineNumbers>@for (line of lines(); track $index) {<span t0CodeBlockLine [variant]="$index >= 5 && $index <= 9 ? 'highlighted' : 'default'">@for (token of line; track $index) {<span [class]="tokenClass" [style]="token.style">{{ token.content }}</span>}</span>}</pre>
      </div>
    </div>
  `,
})
export class CodeBlockDemo {
  protected readonly code = code;
  protected readonly tokenClass = HIGHLIGHT_TOKEN_CLASS;
  protected readonly wrap = signal(false);
  protected readonly lines = highlightedCode(
    () => code,
    () => 'ts',
  );

  protected download() {
    download(code, 'route.ts');
  }
}
