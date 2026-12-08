import { Component } from '@angular/core';
import { Separator } from '@/components/ui/separator/separator';

@Component({
  selector: 'docs-separator-vertical-demo',
  imports: [Separator],
  template: `
    <div class="flex h-5 items-center gap-4 text-sm">
      <div>Blog</div>
      <div t0Separator orientation="vertical"></div>
      <div>Docs</div>
      <div t0Separator orientation="vertical"></div>
      <div>Source</div>
    </div>
  `,
})
export class SeparatorVerticalDemo {}
