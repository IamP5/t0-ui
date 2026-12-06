import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-label-lab',
  imports: [Checkbox, Input, Label, Switch],
  template: `
    <div class="mx-auto grid max-w-sm gap-4">
      <label t0Label><button t0Checkbox></button> Around a checkbox</label>
      <label t0Label><button t0Switch></button> Around a switch</label>
      <label t0Label><button t0Switch disabled></button> Around a disabled switch</label>
      <div class="grid gap-2">
        <label t0Label for="label-lab-name">Beside an input</label>
        <input t0Input id="label-lab-name" />
      </div>
    </div>
  `,
})
export class LabelLab {}
