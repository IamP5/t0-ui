import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Kbd } from '@/components/ui/kbd/kbd';

@Component({
  selector: 'docs-kbd-button-demo',
  imports: [Button, Kbd],
  template: `
    <button t0Button variant="outline" type="button">
      Accept
      <kbd t0Kbd data-icon="inline-end" class="translate-x-0.5">⏎</kbd>
    </button>
  `,
})
export class KbdButtonDemo {}
