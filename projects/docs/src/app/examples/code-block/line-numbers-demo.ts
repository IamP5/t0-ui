import { Component } from '@angular/core';
import { CodeBlock, CodeBlockContent } from '@/components/ui/code-block/code-block';

const code = `{
  "name": "chat",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build"
  }
}`;

@Component({
  selector: 'docs-code-block-line-numbers-demo',
  imports: [CodeBlock, CodeBlockContent],
  template: `
    <div class="w-full max-w-md">
      <div t0CodeBlock>
        <pre t0CodeBlockContent lineNumbers [code]="code"></pre>
      </div>
    </div>
  `,
})
export class CodeBlockLineNumbersDemo {
  protected readonly code = code;
}
