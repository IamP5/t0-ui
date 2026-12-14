import { Component, signal } from '@angular/core';
import { ColorPicker, ColorPickerSwatches, ColorPickerSwatchItem } from '@/components/ui/color-picker/color-picker';

@Component({
  selector: 'docs-color-picker-swatches-demo',
  imports: [ColorPicker, ColorPickerSwatches, ColorPickerSwatchItem],
  template: `
    <div t0ColorPicker [(value)]="color" aria-label="Label color" class="w-auto items-center">
      <div t0ColorPickerSwatches aria-label="Presets">
        @for (preset of presets; track preset.value) {
          <button t0ColorPickerSwatchItem [value]="preset.value" [attr.aria-label]="preset.name"></button>
        }
      </div>
      <p class="text-sm text-muted-foreground">{{ color() }}</p>
    </div>
  `,
})
export class ColorPickerSwatchesDemo {
  protected readonly color = signal('#8b5cf6');
  protected readonly presets = [
    { name: 'Red', value: '#ef4444' },
    { name: 'Amber', value: '#f59e0b' },
    { name: 'Green', value: '#22c55e' },
    { name: 'Blue', value: '#3b82f6' },
    { name: 'Violet', value: '#8b5cf6' },
    { name: 'Pink', value: '#ec4899' },
  ];
}
