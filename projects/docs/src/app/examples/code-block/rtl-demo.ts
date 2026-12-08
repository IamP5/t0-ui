import { Component } from '@angular/core';
import { LucideTerminal } from '@lucide/angular';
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
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ description: string; title: string }> = {
  en: {
    dir: 'ltr',
    values: {
      description: 'Install the packages, then start the dev server.',
      title: 'Terminal',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      description: 'ثبّت الحزم، ثم شغّل خادم التطوير.',
      title: 'الطرفية',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      description: 'התקן את החבילות, ואז הפעל את שרת הפיתוח.',
      title: 'מסוף',
    },
  },
};

const code = `pnpm add ai @ai-sdk/react zod
pnpm dev`;

@Component({
  selector: 'docs-code-block-rtl-demo',
  imports: [
    CodeBlock,
    CodeBlockActions,
    CodeBlockContent,
    CodeBlockCopyButton,
    CodeBlockHeader,
    CodeBlockLine,
    CodeBlockTitle,
    LucideTerminal,
  ],
  template: `
    <div class="flex w-full max-w-md flex-col gap-3 text-sm" [attr.dir]="dir()">
      <p>{{ t().description }}</p>
      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle><svg lucideTerminal />{{ t().title }}</div>
          <div t0CodeBlockActions>
            <button t0CodeBlockCopyButton [value]="code"></button>
          </div>
        </div>
        <pre t0CodeBlockContent lineNumbers>@for (line of lines(); track $index) {<span t0CodeBlockLine>@for (token of line; track $index) {<span [class]="tokenClass" [style]="token.style">{{ token.content }}</span>}</span>}</pre>
      </div>
    </div>
  `,
})
export class CodeBlockRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly code = code;
  protected readonly tokenClass = HIGHLIGHT_TOKEN_CLASS;
  protected readonly lines = highlightedCode(
    () => code,
    () => 'bash',
  );
}
