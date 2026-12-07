import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';

// Upstream styles a plain <a> with buttonVariants. The registry Button takes an <a> itself.
@Component({
  selector: 'docs-button-render-demo',
  imports: [Button],
  template: `<a t0Button href="#" variant="secondary" size="sm">Login</a>`,
})
export class ButtonRenderDemo {}
