import { Component } from '@angular/core';

// shadcn's shimmer-color-* utilities are not in motion.css, so the demo sets the variable they set, as the page shows.
@Component({
  selector: 'docs-shimmer-color-demo',
  template: `
    <div class="flex flex-col items-center gap-2 text-sm text-muted-foreground">
      <p class="shimmer [--shimmer-color:var(--color-blue-500)]">Generating response&hellip;</p>
      <p class="shimmer [--shimmer-color:#378ADD]">Generating response&hellip;</p>
    </div>
  `,
})
export class ShimmerColorDemo {}
