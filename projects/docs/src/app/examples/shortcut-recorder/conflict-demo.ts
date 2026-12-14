import { Component, signal } from '@angular/core';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import {
  ShortcutRecorder,
  ShortcutRecorderKeys,
  type ShortcutRecorderValueChange,
} from '@/components/ui/shortcut-recorder/shortcut-recorder';

const taken: Readonly<Record<string, string>> = { 'mod+b': 'Bold', 'mod+i': 'Italic' };

@Component({
  selector: 'docs-shortcut-recorder-conflict-demo',
  imports: [Field, FieldError, FieldLabel, ShortcutRecorder, ShortcutRecorderKeys],
  template: `
    <div t0Field [invalid]="!!conflict()" class="w-full max-w-xs">
      <label t0FieldLabel>Insert a link</label>
      <button t0ShortcutRecorder [(value)]="shortcut" (beforeValueChange)="check($event)" (recordingChange)="conflict.set('')">
        <span t0ShortcutRecorderKeys></span>
      </button>
      @if (conflict(); as name) {
        <p t0FieldError>{{ name }} has these keys. Press others.</p>
      }
    </div>
  `,
})
export class ShortcutRecorderConflictDemo {
  protected readonly shortcut = signal('mod+k');
  protected readonly conflict = signal('');

  protected check(change: ShortcutRecorderValueChange): void {
    const name = taken[change.value] ?? '';
    this.conflict.set(name);
    if (name) change.cancel();
  }
}
