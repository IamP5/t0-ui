import { Component } from '@angular/core';
import { Kbd, KbdGroup } from '@/components/ui/kbd/kbd';

@Component({
  selector: 'docs-kbd-demo',
  imports: [Kbd, KbdGroup],
  template: `
    <div class="flex flex-col items-center gap-4">
      <kbd t0KbdGroup>
        <kbd t0Kbd>⌘</kbd>
        <kbd t0Kbd>⇧</kbd>
        <kbd t0Kbd>⌥</kbd>
        <kbd t0Kbd>⌃</kbd>
      </kbd>
      <kbd t0KbdGroup>
        <kbd t0Kbd>Ctrl</kbd>
        <span>+</span>
        <kbd t0Kbd>B</kbd>
      </kbd>
    </div>
  `,
})
export class KbdDemo {}
