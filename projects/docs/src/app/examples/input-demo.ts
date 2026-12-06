import { Component } from '@angular/core';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-demo',
  imports: [Input],
  template: `
    <input t0Input type="email" placeholder="Email" aria-label="Email" class="max-w-sm" />
  `,
})
export class InputDemo {}
