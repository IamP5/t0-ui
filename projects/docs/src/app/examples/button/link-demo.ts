import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-button-link-demo',
  imports: [Button],
  template: `<button t0Button variant="link">Link</button>`,
})
export class ButtonLinkDemo {}
