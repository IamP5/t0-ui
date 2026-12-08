import { Component } from '@angular/core';

// shadcn's shimmer-none utility is not in motion.css, so the demo sets the two variables it sets, as the page shows.
@Component({
  selector: 'docs-shimmer-none-demo',
  template: `
    <div class="flex flex-col items-center gap-3 text-sm text-muted-foreground">
      <p class="shimmer md:[--shimmer-image:none] md:[--shimmer-text-fill:currentColor]">Generating response&hellip;</p>
      <p class="font-mono text-xs">md:[--shimmer-image:none] md:[--shimmer-text-fill:currentColor]</p>
    </div>
  `,
})
export class ShimmerNoneDemo {}
