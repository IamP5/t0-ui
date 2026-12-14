import { Component } from '@angular/core';
import { CopyButton } from '@/components/ui/copy-button/copy-button';

@Component({
  selector: 'docs-copy-button-sizes-demo',
  imports: [CopyButton],
  template: `
    <div class="flex flex-col items-center gap-4">
      <div class="flex flex-wrap items-center justify-center gap-2">
        <button t0CopyButton size="xs" value="#0ea5e9">Copy hex</button>
        <button t0CopyButton size="sm" value="rgb(14 165 233)">Copy RGB</button>
        <button t0CopyButton value="hsl(199 89% 48%)">Copy HSL</button>
        <button t0CopyButton size="lg" value="oklch(0.69 0.17 237)">Copy OKLCH</button>
      </div>
      <div class="flex flex-wrap items-center justify-center gap-2">
        <button t0CopyButton size="icon-xs" value="sky" aria-label="Copy the name"></button>
        <button t0CopyButton size="icon-sm" value="--sky-500" aria-label="Copy the variable"></button>
        <button t0CopyButton size="icon" value="bg-sky-500" aria-label="Copy the background class"></button>
        <button t0CopyButton size="icon-lg" value="text-sky-500" aria-label="Copy the text class"></button>
      </div>
    </div>
  `,
})
export class CopyButtonSizesDemo {}
