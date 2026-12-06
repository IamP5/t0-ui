import { Component } from '@angular/core';
import { Separator } from '@/components/ui/separator/separator';

@Component({
  selector: 'docs-separator-demo',
  imports: [Separator],
  template: `
    <div class="grid max-w-sm gap-4 text-sm">
      <div class="grid gap-1">
        <h4 class="font-medium">t0-ui</h4>
        <p class="text-muted-foreground">Components you copy into your app and own.</p>
      </div>
      <div t0Separator></div>
      <div class="flex h-5 items-center gap-4">
        <span>Docs</span>
        <div t0Separator orientation="vertical"></div>
        <span>Source</span>
        <div t0Separator orientation="vertical"></div>
        <span>Themes</span>
      </div>
    </div>
  `,
})
export class SeparatorDemo {}
