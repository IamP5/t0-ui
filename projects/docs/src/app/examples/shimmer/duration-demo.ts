import { Component } from '@angular/core';

@Component({
  selector: 'docs-shimmer-duration-demo',
  template: `
    <div class="mx-auto grid w-full max-w-lg gap-6 text-center text-sm text-muted-foreground sm:grid-cols-2">
      <div class="flex flex-col gap-3">
        <p class="shimmer">Generating response&hellip;</p>
        <p class="font-mono text-xs">shimmer</p>
      </div>
      <div class="flex flex-col gap-3">
        <p class="shimmer [--shimmer-duration:1s]">Generating response&hellip;</p>
        <p class="font-mono text-xs">[--shimmer-duration:1s]</p>
      </div>
    </div>
  `,
})
export class ShimmerDurationDemo {}
