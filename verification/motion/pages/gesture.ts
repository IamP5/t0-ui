import { Component, provideZonelessChangeDetection, viewChild } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { bindDrag, dragThreshold } from '@ui-sdk/core';
import { Drag, Hold, Scrub, type DragEnd, type DragPoint } from '@/lib/gesture';

@Component({
  selector: 'app-root',
  imports: [Drag, Hold, Scrub],
  template: `
    <div id="room" class="relative m-10 h-40 w-[500px] border-4">
      <div id="photo" t0Drag #photo="t0Drag" bounds="parent" aria-label="Photo" class="motion-follow absolute top-5 left-5 size-25 bg-accent" (dragEnd)="ends.push($event)" (settle)="settled.push($event)">
        <button id="inside" class="size-25" (click)="clicks = clicks + 1">Open</button>
      </div>
    </div>
    <div id="card" t0Drag [snapPoints]="[0, 250, 500]" aria-label="Card" class="motion-follow m-10 size-25 bg-accent" (dragEnd)="ends.push($event)" (settle)="settled.push($event)"></div>
    <button id="hold" t0Hold class="m-10 border p-4" (holdComplete)="holds.push('complete')" (holdCancel)="holds.push('cancel')" (click)="holds.push('click')">Hold to delete</button>
    <div id="panel" t0Drag aria-label="Panel" class="motion-follow m-10 grid w-60 gap-4 border p-4">
      <span id="scrub" t0Scrub aria-label="Opacity">Opacity</span>
      <div id="core" class="h-6 bg-muted" (pointerdown)="follow($event)">{{ followed }}</div>
      <div id="inner" t0Drag aria-label="Inner" class="motion-follow size-10 bg-accent"></div>
    </div>
  `,
})
export class App {
  readonly photo = viewChild.required<Drag>('photo');
  readonly ends: DragEnd[] = [];
  readonly settled: DragPoint[] = [];
  readonly holds: string[] = [];
  clicks = 0;
  followed = 0;

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  /** A drag of ui-sdk's own, as in a list that reorders. It takes the pointer when it starts, and not with the press. */
  follow(event: PointerEvent): void {
    bindDrag(event.currentTarget as HTMLElement, event, {
      threshold: dragThreshold,
      onStart: () => true,
      onMove: ({ movementX }) => (this.followed += movementX),
      onEnd: () => {},
    });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
