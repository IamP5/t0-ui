import { Component } from '@angular/core';
import { Kbd, KbdGroup } from '@/components/ui/kbd/kbd';

@Component({
  selector: 'docs-kbd-group-demo',
  imports: [Kbd, KbdGroup],
  template: `
    <div class="flex flex-col items-center gap-4">
      <p class="text-sm text-muted-foreground">
        Use
        <kbd t0KbdGroup>
          <kbd t0Kbd>Ctrl + B</kbd>
          <kbd t0Kbd>Ctrl + K</kbd>
        </kbd>
        to open the command palette
      </p>
    </div>
  `,
})
export class KbdGroupDemo {}
