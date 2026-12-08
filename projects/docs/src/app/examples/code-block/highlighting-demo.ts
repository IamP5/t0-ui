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

const code = `{
  "location": "San Francisco",
  "temperature": 18,
  "unit": "celsius",
  "conditions": ["fog", "wind"]
}`;

@Component({
  selector: 'docs-code-block-highlighting-demo',
  imports: [CodeBlock, CodeBlockContent, CodeBlockHeader, CodeBlockLine, CodeBlockTitle],
  template: `
    <div class="w-full max-w-md">
      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle>getWeather output</div>
        </div>
        <pre t0CodeBlockContent>@for (line of lines(); track $index) {<span t0CodeBlockLine>@for (token of line; track $index) {<span [class]="tokenClass" [style]="token.style">{{ token.content }}</span>}</span>}</pre>
      </div>
    </div>
  `,
})
export class CodeBlockHighlightingDemo {
  protected readonly tokenClass = HIGHLIGHT_TOKEN_CLASS;
  protected readonly lines = highlightedCode(
    () => code,
    () => 'json',
  );
}
