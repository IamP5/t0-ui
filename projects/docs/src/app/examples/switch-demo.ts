import { Component } from '@angular/core';
import { Label } from '@/components/ui/label/label';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-switch-demo',
  imports: [Label, Switch],
  template: `
    <label t0Label>
      <button t0Switch></button>
      Airplane mode
    </label>
  `,
})
export class SwitchDemo {}
