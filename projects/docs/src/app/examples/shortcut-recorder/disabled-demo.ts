import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { ShortcutRecorder, ShortcutRecorderKeys } from '@/components/ui/shortcut-recorder/shortcut-recorder';

@Component({
  selector: 'docs-shortcut-recorder-disabled-demo',
  imports: [Field, FieldDescription, FieldLabel, ShortcutRecorder, ShortcutRecorderKeys],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-6">
      <div t0Field disabled>
        <label t0FieldLabel>Lock the screen</label>
        <button t0ShortcutRecorder defaultValue="mod+ctrl+q"><span t0ShortcutRecorderKeys></span></button>
        <p t0FieldDescription>Your organization sets these keys.</p>
      </div>
      <div t0Field>
        <label t0FieldLabel>Take a note</label>
        <button t0ShortcutRecorder defaultValue="mod+alt+m"><span t0ShortcutRecorderKeys></span></button>
      </div>
    </div>
  `,
})
export class ShortcutRecorderDisabledDemo {}
