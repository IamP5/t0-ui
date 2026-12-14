import { Component, afterNextRender, signal, viewChild } from '@angular/core';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { ShortcutRecorder, ShortcutRecorderKeys } from '@/components/ui/shortcut-recorder/shortcut-recorder';

@Component({
  selector: 'docs-shortcut-recorder-lab',
  imports: [Field, FieldError, FieldLabel, Input, ShortcutRecorder, ShortcutRecorderKeys],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-6">
      <input t0Input aria-label="An input" placeholder="An input" />
      <button t0ShortcutRecorder aria-label="Empty"><span t0ShortcutRecorderKeys></span></button>
      <button t0ShortcutRecorder aria-label="Records" #starts="t0ShortcutRecorder"><span t0ShortcutRecorderKeys></span></button>
      <button t0ShortcutRecorder aria-label="Every modifier" defaultValue="mod+ctrl+alt+shift+pagedown"><span t0ShortcutRecorderKeys></span></button>
      <button t0ShortcutRecorder aria-label="Locked" defaultValue="mod+q" disabled><span t0ShortcutRecorderKeys></span></button>
      <div t0Field invalid>
        <label t0FieldLabel>Wrong</label>
        <button t0ShortcutRecorder defaultValue="mod+w"><span t0ShortcutRecorderKeys></span></button>
        <p t0FieldError>The browser closes the tab with these keys.</p>
      </div>
      <button t0ShortcutRecorder aria-label="Narrow" placeholder="More text than there is room for" class="w-32"><span t0ShortcutRecorderKeys></span></button>
      <button t0ShortcutRecorder aria-label="At the end" [(value)]="value"><span t0ShortcutRecorderKeys class="justify-end"></span></button>
    </div>
  `,
})
export class ShortcutRecorderLab {
  protected readonly value = signal('alt+up');
  private readonly recording = viewChild.required<ShortcutRecorder>('starts');

  constructor() {
    afterNextRender(() => this.recording().start());
  }
}
