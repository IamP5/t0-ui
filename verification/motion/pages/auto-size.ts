import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AutoSize } from '@/lib/auto-size';

@Component({
  selector: 'app-root',
  imports: [AutoSize],
  template: `
    <div id="box" t0AutoSize class="motion-morph flow-root overflow-clip border p-2"><div class="my-3" [style.height.px]="size()"></div></div>
    <div id="plain" t0AutoSize class="flow-root overflow-clip"><div [style.height.px]="size()"></div></div>
    <div id="own" t0AutoSize class="flow-root overflow-clip transition-[height] duration-300"><div [style.height.px]="size()"></div></div>
    <div id="step" t0AutoSize class="motion-morph flow-root overflow-clip">
      @if (size() > 150) {
        <p>One<br />Two<br />Three</p>
      } @else {
        <section>One</section>
      }
    </div>
    <div id="wide" t0AutoSize axis="inline" class="motion-morph flow-root w-fit overflow-clip"><div class="h-4 w-max" [style.width.px]="size()"></div></div>
    <div id="held" t0AutoSize axis="inline" class="motion-morph inline-grid grid-cols-1 overflow-clip">
      <div class="h-4"><span class="inline-block" [style.width.px]="held()"></span></div>
    </div>
    <div id="outer" t0AutoSize class="motion-morph flow-root overflow-clip">
      <div><div id="inner" class="motion-morph" [style.height.px]="inner()"></div></div>
    </div>
  `,
})
export class App {
  readonly size = signal(100);
  readonly inner = signal(100);
  /** The width of what is in #held. Nothing else changes with it: a size another observer reports in the same frame hides a loop. */
  readonly held = signal(100);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
