import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Flip, FlipItem, injectViewTransition } from '@/lib/flip';
import { Drag } from '@/lib/gesture';

@Component({
  selector: 'app-root',
  imports: [Drag, Flip, FlipItem],
  template: `
    <div id="scroller" class="h-40 overflow-y-auto border-4">
      <ul id="list" t0Flip>
        @for (key of keys(); track key) {
          <li
            class="motion-presence motion-morph h-10 w-40"
            [id]="key"
            [t0FlipItem]="key"
            [attr.data-dragging]="dragged() === key ? '' : null"
            [class.translate-y-(--drag-y)]="dragged() === key"
          >
            {{ key }}
          </li>
        }
      </ul>
    </div>
    <table>
      <tbody t0Flip>
        @for (key of keys(); track key) {
          <tr [id]="'row-' + key" [t0FlipItem]="key"><td class="border p-2">{{ key }}</td></tr>
        }
      </tbody>
    </table>
    <ul id="cards" t0Flip>
      @for (key of keys(); track key) {
        <li class="motion-follow h-10 w-40" [id]="'card-' + key" [t0FlipItem]="key" t0Drag axis="y" [attr.aria-label]="key">{{ key }}</li>
      }
    </ul>
    <button id="origin" class="size-10 border">Theme</button>
    <output id="drawn">{{ drawn() }}</output>
  `,
})
export class App {
  readonly keys = signal(['a', 'b', 'c', 'd']);
  readonly dragged = signal<string | null>(null);
  readonly drawn = signal(0);
  readonly transition = injectViewTransition();

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
