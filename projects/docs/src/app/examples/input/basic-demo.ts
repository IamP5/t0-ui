import { Component } from '@angular/core';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-basic-demo',
  imports: [Input],
  template: `<input t0Input aria-label="Text" placeholder="Enter text" />`,
})
export class InputBasicDemo {}
