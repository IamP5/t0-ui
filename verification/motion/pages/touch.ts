import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { bindDrag, dragThreshold } from '@ui-sdk/core';
import { CardStack, CardStackItem, type CardStackDismiss } from '@/components/ui/card-stack/card-stack';
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer/drawer';
import { HoldToConfirm } from '@/components/ui/hold-to-confirm/hold-to-confirm';
import { SignaturePad, SignaturePadCanvas, type Signature } from '@/components/ui/signature-pad/signature-pad';
import { Slider } from '@/components/ui/slider/slider';
import { Drag, Scrub } from '@/lib/gesture';

// Every gesture of `@/lib/gesture` with what an app puts inside it: text, a button, a link, a field,
// two scrollers, a slider and a signature pad. And a drawer with a list longer than its sheet.
@Component({
  selector: 'app-root',
  imports: [
    CardStack,
    CardStackItem,
    Drag,
    Drawer,
    DrawerBackdrop,
    DrawerContent,
    DrawerTitle,
    DrawerTrigger,
    HoldToConfirm,
    Scrub,
    SignaturePad,
    SignaturePadCanvas,
    Slider,
  ],
  template: `
    <div class="grid w-90 gap-4 p-4">
      <div t0CardStack id="stack" aria-label="Places" (dismiss)="left($event)">
        <div t0CardStackItem id="a" value="a" aria-label="a">
          <div id="a-card" class="grid gap-2 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <p id="a-text">A place by the sea</p>
            <button id="a-button" class="h-10 border" (click)="clicks.push('button')">Open</button>
            <a id="a-link" href="#linked" class="h-10 border">Read more</a>
            <input id="a-input" aria-label="Note" class="h-10 border" />
            <div id="a-list" class="h-16 overflow-y-auto border"><div class="h-80">Rows</div></div>
            <div id="a-strip" class="overflow-x-auto border"><div class="h-10 w-[900px]">Photos</div></div>
            <div t0Slider id="a-slider" aria-label="Volume" [(value)]="volume"></div>
            <div t0SignaturePad [value]="signature()" (valueChange)="signature.set($event)">
              <canvas t0SignaturePadCanvas id="a-pad" class="aspect-auto h-16"></canvas>
            </div>
          </div>
        </div>
        <div t0CardStackItem id="b" value="b" aria-label="b">
          <div id="b-card" class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">A place in the hills</div>
        </div>
      </div>
      <div id="panel" t0Drag aria-label="Panel" class="motion-follow grid gap-2 border p-4" (dragStart)="starts.push('panel')">
        <p id="panel-text">A panel</p>
        <button id="panel-button" class="h-10 border" (click)="clicks.push('panel')">Open</button>
        <div id="panel-core" class="h-10 bg-muted" (pointerdown)="follow($event)">{{ followed() }}</div>
      </div>
      <span id="scrub" t0Scrub [(value)]="opacity" aria-label="Opacity" class="border p-3"><b id="scrub-text">Opacity</b> {{ opacity() }}</span>
      <div id="hold" t0HoldToConfirm (confirm)="holds.push('confirm')" (cancel)="holds.push('cancel')"><span id="hold-text">Hold to delete</span></div>
      <ng-container t0Drawer driver="scroll-snap" [(open)]="open">
        <button id="open" t0DrawerTrigger>Open</button>
        <div t0DrawerBackdrop></div>
        <div id="sheet" t0DrawerContent>
          <h2 id="title" t0DrawerTitle class="p-4">Rows</h2>
          <div id="rows" class="min-h-0 flex-1 overflow-y-auto">
            @for (row of rows; track row) {
              <p class="h-10 px-4">Row {{ row }}</p>
            }
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class App {
  readonly volume = signal<number | number[]>(20);
  readonly signature = signal<Signature | null>(null);
  readonly opacity = signal(50);
  readonly followed = signal(0);
  readonly open = signal(false);
  readonly rows = Array.from({ length: 60 }, (_, index) => index + 1);
  readonly clicks: string[] = [];
  readonly starts: string[] = [];
  readonly holds: string[] = [];
  readonly events: string[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  left(event: CardStackDismiss): void {
    this.events.push(`${event.value} ${event.direction} ${event.reason} ${event.source}`);
  }

  /** A drag of ui-sdk's own on the element that is pressed, as a list that reorders has. It takes the pointer when it starts. */
  follow(event: PointerEvent): void {
    bindDrag(event.currentTarget as HTMLElement, event, {
      threshold: dragThreshold,
      onStart: () => true,
      onMove: ({ movementX }) => this.followed.update((by) => by + movementX),
      onEnd: () => {},
    });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] }).then(() => {
  const slider = document.getElementById('a-slider')!;
  slider.querySelector('[data-slot="slider-thumb"]')!.id = 'a-thumb';
  slider.querySelector('[data-slot="slider-track"]')!.id = 'a-track';
});
