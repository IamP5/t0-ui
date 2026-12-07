import { Component } from '@angular/core';
import { Label } from '@/components/ui/label/label';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-switch-demo',
  imports: [Label, Switch],
  template: `
    <div class="flex items-center space-x-2">
      <button t0Switch id="airplane-mode"></button>
      <label t0Label for="airplane-mode">Airplane Mode</label>
    </div>
  `,
})
export class SwitchDemo {}
