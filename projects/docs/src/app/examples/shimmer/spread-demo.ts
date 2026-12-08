import { Component } from '@angular/core';

@Component({
  selector: 'docs-shimmer-spread-demo',
  template: `
    <div class="mx-auto grid w-full max-w-lg gap-6 text-center text-sm text-muted-foreground sm:grid-cols-2">
      <div class="flex flex-col gap-3">
        <p class="shimmer [--shimmer-spread:--spacing(4)]">Generating response&hellip;</p>
        <p class="font-mono text-xs">[--shimmer-spread:--spacing(4)]</p>
      </div>
      <div class="flex flex-col gap-3">
        <p class="shimmer [--shimmer-spread:--spacing(24)]">Generating response&hellip;</p>
        <p class="font-mono text-xs">[--shimmer-spread:--spacing(24)]</p>
      </div>
    </div>
  `,
})
export class ShimmerSpreadDemo {}
