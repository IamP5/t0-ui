import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { useShortcut } from '@ui-sdk/angular/shortcuts';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog/dialog';
import {
  ShortcutRecorder,
  ShortcutRecorderKeys,
} from '@/components/ui/shortcut-recorder/shortcut-recorder';

@Component({
  selector: 'app-root',
  imports: [
    Dialog,
    DialogContent,
    DialogTitle,
    DialogTrigger,
    ShortcutRecorder,
    ShortcutRecorderKeys,
  ],
  template: `
    <div class="flex w-80 flex-col items-start gap-8 p-10">
      <button id="before">Before</button>
      <button
        t0ShortcutRecorder
        id="first"
        aria-label="First"
        [(value)]="value"
        (recordingChange)="recordings.push($event)"
      >
        <span t0ShortcutRecorderKeys></span>
      </button>
      <button id="after">After</button>
      <button id="start" (click)="recorder.start()">Start</button>
      <button t0ShortcutRecorder #recorder="t0ShortcutRecorder" id="second" aria-label="Second">
        <span t0ShortcutRecorderKeys></span>
      </button>
      <div t0Dialog>
        <button t0DialogTrigger id="dialog-open">Open</button>
        <div t0DialogContent>
          <h2 t0DialogTitle>Keys</h2>
          <button t0ShortcutRecorder id="inside" aria-label="Inside">
            <span t0ShortcutRecorderKeys></span>
          </button>
        </div>
      </div>
    </div>
  `,
})
export class App {
  readonly value = signal('');
  readonly recordings: boolean[] = [];
  runs = 0;

  constructor() {
    useShortcut(this.value, () => void this.runs++);
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
