import { Component } from '@angular/core';
import { CodeBlock, CodeBlockContent } from '@/components/ui/code-block/code-block';

const output = `$ pnpm build
> next build

 ✓ Compiled successfully in 4.2s
 ✓ Generating static pages (12/12)

Route (app)                Size  First Load JS
┌ ○ /                    1.9 kB         112 kB
├ ○ /_not-found           993 B         103 kB
└ ƒ /api/chat             141 B         102 kB`;

@Component({
  selector: 'docs-code-block-basic-demo',
  imports: [CodeBlock, CodeBlockContent],
  template: `
    <div class="w-full max-w-md">
      <div t0CodeBlock>
        <pre t0CodeBlockContent [code]="output"></pre>
      </div>
    </div>
  `,
})
export class CodeBlockBasicDemo {
  protected readonly output = output;
}
