import { Component } from '@angular/core';
import { Separator } from '@/components/ui/separator/separator';

@Component({
  selector: 'docs-separator-lab',
  imports: [Separator],
  template: `
    <div class="flex flex-col gap-4 text-sm">
      <span>Above</span>
      <div t0Separator></div>
      <span>Below</span>
      <div class="flex h-5 items-center gap-3">
        <span>Left</span>
        <div t0Separator orientation="vertical"></div>
        <span>Right</span>
      </div>
    </div>
  `,
})
export class SeparatorLab {}
