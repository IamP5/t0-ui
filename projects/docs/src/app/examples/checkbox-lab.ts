import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Label } from '@/components/ui/label/label';

@Component({
  selector: 'docs-checkbox-lab',
  imports: [Checkbox, Field, FieldLabel, Label],
  template: `
    <div class="flex flex-wrap items-center gap-6">
      <label t0Label><button t0Checkbox></button> Unchecked</label>
      <label t0Label><button t0Checkbox defaultChecked></button> Checked</label>
      <label t0Label><button t0Checkbox defaultChecked="indeterminate"></button> Mixed</label>
      <label t0Label><button t0Checkbox disabled></button> Disabled</label>
      <label t0Label><button t0Checkbox defaultChecked disabled></button> Locked while ticked</label>
      <label t0Label><button t0Checkbox defaultChecked readOnly></button> Read-only</label>
      <label t0Label><button t0Checkbox required></button> Required</label>
      <label t0Label><button t0Checkbox class="size-5 rounded-full"></button> Custom class</label>
      <div t0Field [invalid]="true" orientation="horizontal" class="w-auto">
        <button t0Checkbox></button>
        <label t0FieldLabel>Invalid</label>
      </div>
      <div t0Field [invalid]="true" orientation="horizontal" class="w-auto">
        <button t0Checkbox defaultChecked></button>
        <label t0FieldLabel>Ticked with an error</label>
      </div>
    </div>
  `,
})
export class CheckboxLab {}
