import { Component, signal } from '@angular/core';
import { LucideDownload, LucideTerminal, LucideTextWrap } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from '@/components/ui/code-block/code-block';

const output = `$ pnpm lint
apps/web/components/message-list.tsx
  18:22  error  'messages' is possibly 'undefined'. Add a guard before calling map  @typescript-eslint/no-unsafe-call
  42:7   warning  React Hook React.useEffect has a missing dependency: 'scrollToBottom'  react-hooks/exhaustive-deps

✖ 2 problems (1 error, 1 warning)`;

function download(value: string, filename: string) {
  const url = URL.createObjectURL(new Blob([value], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

@Component({
  selector: 'docs-code-block-actions-demo',
  imports: [
    Button,
    CodeBlock,
    CodeBlockActions,
    CodeBlockContent,
    CodeBlockCopyButton,
    CodeBlockHeader,
    CodeBlockTitle,
    LucideDownload,
    LucideTerminal,
    LucideTextWrap,
  ],
  template: `
    <div class="w-full max-w-md">
      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle><svg lucideTerminal />Terminal</div>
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
            <button t0CodeBlockCopyButton [value]="output"></button>
          </div>
        </div>
        <pre t0CodeBlockContent [wrap]="wrap()" [code]="output"></pre>
      </div>
    </div>
  `,
})
export class CodeBlockActionsDemo {
  protected readonly output = output;
  protected readonly wrap = signal(true);

  protected download() {
    download(output, 'lint.log');
  }
}
