import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-button-secondary-demo',
  imports: [Button],
  template: `<button t0Button variant="secondary">Secondary</button>`,
})
export class ButtonSecondaryDemo {}
