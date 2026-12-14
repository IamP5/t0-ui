import { Component, signal } from '@angular/core';
import { useShortcut } from '@ui-sdk/angular/shortcuts';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { ShortcutRecorder, ShortcutRecorderKeys } from '@/components/ui/shortcut-recorder/shortcut-recorder';

@Component({
  selector: 'docs-shortcut-recorder-run-demo',
  imports: [Field, FieldDescription, FieldLabel, ShortcutRecorder, ShortcutRecorderKeys],
  template: `
    <div t0Field class="w-full max-w-xs">
      <label t0FieldLabel>Add a point</label>
      <button t0ShortcutRecorder [(value)]="shortcut"><span t0ShortcutRecorderKeys></span></button>
      <p t0FieldDescription role="status">Points: {{ points() }}</p>
    </div>
  `,
})
export class ShortcutRecorderRunDemo {
  protected readonly shortcut = signal('mod+shift+p');
  protected readonly points = signal(0);

  constructor() {
    useShortcut(this.shortcut, () => this.points.update((points) => points + 1));
  }
}
