import { Component } from '@angular/core';
import { Label } from '@/components/ui/label/label';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-switch-lab',
  imports: [Label, Switch],
  template: `
    <div class="flex flex-wrap items-center gap-6">
      <label t0Label><button t0Switch></button> Off</label>
      <label t0Label><button t0Switch defaultChecked></button> On</label>
      <label t0Label><button t0Switch size="sm" defaultChecked></button> Small</label>
      <label t0Label><button t0Switch disabled defaultChecked></button> Disabled</label>
    </div>
  `,
})
export class SwitchLab {}
