import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-button-ghost-demo',
  imports: [Button],
  template: `<button t0Button variant="ghost">Ghost</button>`,
})
export class ButtonGhostDemo {}
