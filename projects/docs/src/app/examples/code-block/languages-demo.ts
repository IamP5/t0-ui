import { Component } from '@angular/core';
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from '@/components/ui/code-block/code-block';
import { HIGHLIGHT_TOKEN_CLASS } from '@/lib/highlighter';
import { highlightedCode } from '@/lib/use-highlighted-code';

const samples = [
  {
    language: 'css',
    title: 'app/globals.css',
    code: `@import "tailwindcss";

:root {
  --radius: 0.625rem;
}`,
  },
  {
    language: 'python',
    title: 'main.py',
    code: `def greet(name: str) -> str:
    return f"Hello, {name}!"`,
  },
  {
    language: 'text',
    title: 'notes.txt',
    code: 'A language that is not in the list renders as plain text.',
  },
];

@Component({
  selector: 'docs-code-block-languages-demo',
  imports: [CodeBlock, CodeBlockContent, CodeBlockHeader, CodeBlockLine, CodeBlockTitle],
  template: `
    <div class="flex w-full max-w-md flex-col gap-4">
      @for (sample of samples; track sample.language) {
        <div t0CodeBlock>
          <div t0CodeBlockHeader>
            <div t0CodeBlockTitle>{{ sample.title }}</div>
          </div>
          <pre t0CodeBlockContent>@for (line of sample.lines(); track $index) {<span t0CodeBlockLine>@for (token of line; track $index) {<span [class]="tokenClass" [style]="token.style">{{ token.content }}</span>}</span>}</pre>
        </div>
      }
    </div>
  `,
})
export class CodeBlockLanguagesDemo {
  protected readonly tokenClass = HIGHLIGHT_TOKEN_CLASS;
  protected readonly samples = samples.map((sample) => ({
    ...sample,
    lines: highlightedCode(
      () => sample.code,
      () => sample.language,
    ),
  }));
}
