import { Component, signal } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { ShortcutRecorder, ShortcutRecorderKeys } from '@/components/ui/shortcut-recorder/shortcut-recorder';

@Component({
  selector: 'docs-shortcut-recorder-demo',
  imports: [Field, FieldDescription, FieldLabel, ShortcutRecorder, ShortcutRecorderKeys],
  template: `
    <div t0Field class="w-full max-w-xs">
      <label t0FieldLabel>Open search</label>
      <button t0ShortcutRecorder [(value)]="shortcut"><span t0ShortcutRecorderKeys></span></button>
      <p t0FieldDescription>Press the field, then the keys. Backspace clears it.</p>
    </div>
  `,
})
export class ShortcutRecorderDemo {
  protected readonly shortcut = signal('mod+shift+k');
}
