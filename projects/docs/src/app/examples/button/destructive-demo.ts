import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-button-destructive-demo',
  imports: [Button],
  template: `<button t0Button variant="destructive">Destructive</button>`,
})
export class ButtonDestructiveDemo {}
