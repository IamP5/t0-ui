import { Component, signal } from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { Button } from '@/components/ui/button/button';
import {
  ColorPicker,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
} from '@/components/ui/color-picker/color-picker';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-color-picker-field-demo',
  imports: [
    Button,
    ColorPicker,
    ColorPickerInput,
    ColorPickerSlider,
    ColorPickerSliderThumb,
    ColorPickerSwatch,
    Field,
    FieldDescription,
    FieldLabel,
    FormField,
    FormRoot,
    InputGroup,
    InputGroupAddon,
  ],
  template: `
    <form class="flex w-full max-w-64 flex-col gap-4" [formRoot]="team">
      <div t0Field>
        <label t0FieldLabel>Team color</label>
        <div t0ColorPicker [formField]="team.color">
          <div t0InputGroup>
            <div t0InputGroupAddon><div t0ColorPickerSwatch size="sm"></div></div>
            <input t0ColorPickerInput aria-label="Hex" />
          </div>
          <div t0ColorPickerSlider channel="hue">
            <div t0ColorPickerSliderThumb></div>
          </div>
        </div>
        <p t0FieldDescription>It is behind the name of the team.</p>
      </div>
      <div class="flex items-center gap-3">
        <button t0Button type="submit">Save</button>
        <p role="status" class="text-sm text-muted-foreground">{{ saved() ? 'Saved: ' + saved() : '' }}</p>
      </div>
    </form>
  `,
})
export class ColorPickerFieldDemo {
  protected readonly team = form(signal({ color: '#14b8a6' }), {
    submission: { action: async (team) => this.saved.set(team.color().value()) },
  });
  protected readonly saved = signal('');
}
