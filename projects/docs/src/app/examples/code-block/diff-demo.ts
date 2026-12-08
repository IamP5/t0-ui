import { Component } from '@angular/core';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
  type CodeBlockLineVariant,
} from '@/components/ui/code-block/code-block';

const patch = ` export function Greeting({ name }: { name: string }) {
-  return <p>Hello, {name}</p>
+  return <p className="text-sm text-muted-foreground">
+    Hello, {name}!
+  </p>
 }`;

function getVariant(line: string): CodeBlockLineVariant {
  if (line.startsWith('+')) {
    return 'added';
  }

  if (line.startsWith('-')) {
    return 'removed';
  }

  return 'default';
}

@Component({
  selector: 'docs-code-block-diff-demo',
  imports: [CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockLine, CodeBlockTitle],
  template: `
    <div class="w-full max-w-md">
      <div t0CodeBlock>
        <div t0CodeBlockHeader>
          <div t0CodeBlockTitle>components/greeting.tsx</div>
          <div t0CodeBlockActions>
            <button t0CodeBlockCopyButton [value]="patch"></button>
          </div>
        </div>
        <pre t0CodeBlockContent>@for (line of lines; track $index) {<span t0CodeBlockLine [variant]="line.variant">{{ line.text }}</span>}</pre>
      </div>
    </div>
  `,
})
export class CodeBlockDiffDemo {
  protected readonly patch = patch;
  protected readonly lines = patch.split('\n').map((line) => ({ variant: getVariant(line), text: line.slice(1) }));
}
