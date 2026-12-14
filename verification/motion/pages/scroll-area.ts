import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { ScrollArea, ScrollAreaScrollbar } from '@/components/ui/scroll-area/scroll-area';

@Component({
  selector: 'app-root',
  imports: [ScrollArea, ScrollAreaScrollbar],
  template: `
    <button id="before">Before</button>
    <div id="down" t0ScrollArea fade label="Down" class="size-40"><div class="h-[600px]">Down</div></div>
    <div id="across" t0ScrollArea fade label="Across" class="size-40">
      <div class="h-10 w-[600px]">Across</div>
      <div t0ScrollAreaScrollbar orientation="horizontal"></div>
    </div>
    <div id="both" t0ScrollArea fade label="Both" class="size-40">
      <div class="h-[600px] w-[600px]">Both</div>
      <div t0ScrollAreaScrollbar orientation="horizontal"></div>
    </div>
    <div id="fits" t0ScrollArea fade label="Fits" class="size-40">Fits</div>
    <div id="shallow" t0ScrollArea fade label="Shallow" class="size-40 [--scroll-fade-size:--spacing(6)]"><div class="h-[600px]">Shallow</div></div>
    <div id="plain" t0ScrollArea label="Plain" class="size-40"><div class="h-[600px]">Plain</div></div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
