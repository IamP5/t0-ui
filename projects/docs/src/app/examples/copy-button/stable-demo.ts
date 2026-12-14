import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { CopyButton } from '@/components/ui/copy-button/copy-button';

@Component({
  selector: 'docs-copy-button-stable-demo',
  imports: [Button, CopyButton],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <button t0CopyButton stable value="t0_live_2b7e91">Copy key</button>
      <button t0Button variant="ghost">Roll key</button>
    </div>
  `,
})
export class CopyButtonStableDemo {}
