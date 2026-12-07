import { Component } from '@angular/core';
import { LucideFileCode, LucideTerminal } from '@lucide/angular';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
  type CodeBlockLineVariant,
  type CodeBlockSize,
  type CodeBlockVariant,
} from '@/components/ui/code-block/code-block';

const config = `export default {
  registry: "https://t0.dev/r",

  style: "nova",
}
`;

@Component({
  selector: 'docs-code-block-lab',
  imports: [
    CodeBlock,
    CodeBlockActions,
    CodeBlockContent,
    CodeBlockCopyButton,
    CodeBlockFooter,
    CodeBlockHeader,
    CodeBlockLine,
    CodeBlockTitle,
    LucideFileCode,
    LucideTerminal,
  ],
  template: `
    <div class="flex w-full max-w-lg flex-col gap-6">
      @for (variant of variants; track variant) {
        @for (size of sizes; track size) {
          <div t0CodeBlock [variant]="variant" [size]="size">
            <div t0CodeBlockHeader>
              <div t0CodeBlockTitle><svg lucideFileCode />{{ variant }}-{{ size }}.config.ts</div>
              <div t0CodeBlockActions>
                <button t0CodeBlockCopyButton [value]="config" [aria-label]="'Copy the ' + variant + '-' + size + ' config'"></button>
              </div>
            </div>
            <pre t0CodeBlockContent lineNumbers [code]="config"></pre>
            <div t0CodeBlockFooter>{{ variant }}, {{ size }}</div>
          </div>
        }
      }

      <div t0CodeBlock>
        <div t0CodeBlockActions>
          <button t0CodeBlockCopyButton [value]="command" aria-label="Copy the install command"></button>
        </div>
        <pre t0CodeBlockContent [code]="command"></pre>
      </div>

      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle><svg lucideTerminal />Wrapped, from line 40</div>
        </div>
        <pre t0CodeBlockContent wrap lineNumbers startLine="40" [code]="long"></pre>
      </div>

      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle>Line variants</div>
          <div t0CodeBlockActions>
            <button t0CodeBlockCopyButton [value]="diffText" variant="outline" size="icon-sm" aria-label="Copy the diff"></button>
          </div>
        </div>
        <pre t0CodeBlockContent lineNumbers>@for (line of diff; track $index) {<span t0CodeBlockLine [variant]="line.variant">{{ line.text }}</span>}</pre>
      </div>
    </div>
  `,
})
export class CodeBlockLab {
  protected readonly variants: readonly CodeBlockVariant[] = ['default', 'destructive'];
  protected readonly sizes: readonly CodeBlockSize[] = ['default', 'sm'];
  protected readonly config = config;
  protected readonly command = 'npx shadcn add @t0/code-block';
  protected readonly long =
    'const message = "A line that is long enough to run past the edge of the block, so that wrapping shows."\nconsole.log(message)';
  protected readonly diff: readonly { variant: CodeBlockLineVariant; text: string }[] = [
    { variant: 'default', text: 'function total(items) {' },
    { variant: 'removed', text: '  return items.length' },
    { variant: 'added', text: '  return items.reduce((sum, item) => sum + item.price, 0)' },
    { variant: 'default', text: '' },
    { variant: 'highlighted', text: '  // Prices are in cents.' },
    { variant: 'default', text: '}' },
  ];
  protected readonly diffText = this.diff.map((line) => line.text).join('\n');
}
