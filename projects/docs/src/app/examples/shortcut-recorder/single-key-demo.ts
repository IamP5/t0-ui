import { Component, signal } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { ShortcutRecorder, ShortcutRecorderKeys } from '@/components/ui/shortcut-recorder/shortcut-recorder';

@Component({
  selector: 'docs-shortcut-recorder-single-key-demo',
  imports: [Field, FieldDescription, FieldLabel, ShortcutRecorder, ShortcutRecorderKeys],
  template: `
    <div t0Field class="w-full max-w-xs">
      <label t0FieldLabel>Jump</label>
      <button t0ShortcutRecorder [(value)]="key" [requireModifier]="false"><span t0ShortcutRecorderKeys></span></button>
      <p t0FieldDescription>One key is enough here.</p>
    </div>
  `,
})
export class ShortcutRecorderSingleKeyDemo {
  protected readonly key = signal('space');
}
