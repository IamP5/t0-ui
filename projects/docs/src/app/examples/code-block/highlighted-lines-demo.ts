import { Component } from '@angular/core';
import { CodeBlock, CodeBlockContent, CodeBlockLine } from '@/components/ui/code-block/code-block';

const code = `export default {
  experimental: {
    reactCompiler: true,
    viewTransition: true,
  },
  images: {
    remotePatterns: [{ hostname: "avatars.githubusercontent.com" }],
  },
}`;

const highlighted = [2, 3];

@Component({
  selector: 'docs-code-block-highlighted-lines-demo',
  imports: [CodeBlock, CodeBlockContent, CodeBlockLine],
  template: `
    <div class="w-full max-w-md">
      <div t0CodeBlock>
        <pre t0CodeBlockContent lineNumbers>@for (line of lines; track $index) {<span t0CodeBlockLine [variant]="highlighted.includes($index) ? 'highlighted' : 'default'">{{ line }}</span>}</pre>
      </div>
    </div>
  `,
})
export class CodeBlockHighlightedLinesDemo {
  protected readonly lines = code.split('\n');
  protected readonly highlighted = highlighted;
}
