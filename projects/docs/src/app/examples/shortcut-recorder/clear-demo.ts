import { Component, signal } from '@angular/core';
import { LucideX } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ShortcutRecorder, ShortcutRecorderKeys } from '@/components/ui/shortcut-recorder/shortcut-recorder';

@Component({
  selector: 'docs-shortcut-recorder-clear-demo',
  imports: [Button, LucideX, ShortcutRecorder, ShortcutRecorderKeys],
  template: `
    <ul class="flex w-full max-w-sm flex-col gap-3">
      @for (action of actions; track action.name) {
        <li class="flex items-center gap-2">
          <span class="flex-1 text-sm">{{ action.name }}</span>
          <button t0ShortcutRecorder #recorder="t0ShortcutRecorder" [(value)]="action.keys" placeholder="None" [attr.aria-label]="action.name" class="w-40">
            <span t0ShortcutRecorderKeys></span>
          </button>
          <button t0Button variant="ghost" size="icon" [attr.aria-label]="'Clear ' + action.name" [disabled]="!action.keys()" focusableWhenDisabled (action)="recorder.clear()">
            <svg lucideX />
          </button>
        </li>
      }
    </ul>
  `,
})
export class ShortcutRecorderClearDemo {
  protected readonly actions = [
    { name: 'New file', keys: signal('mod+alt+n') },
    { name: 'Duplicate', keys: signal('mod+d') },
    { name: 'Archive', keys: signal('') },
  ];
}
