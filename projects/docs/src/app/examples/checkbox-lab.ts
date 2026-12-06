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
      <div t0Field [invalid]="true" orientation="horizontal" class="w-auto">
        <button t0Checkbox></button>
        <label t0FieldLabel>Invalid</label>
      </div>
    </div>
  `,
})
export class CheckboxLab {}
