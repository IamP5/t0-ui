import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { AutoSize } from '@/lib/auto-size';

@Component({
  selector: 'app-root',
  imports: [AutoSize, Tabs, TabsList, TabsPanel, TabsTab],
  template: `
    <div class="flex flex-col gap-10 p-10">
      <div>
        <div t0Tabs defaultValue="one" class="w-80">
          <div t0TabsList aria-label="Plain">
            <button t0TabsTab id="tab-one" value="one">One</button>
            <button t0TabsTab id="tab-two" value="two">Two</button>
          </div>
          <div t0TabsPanel id="one" value="one" class="flex flex-col"><div class="h-20">One</div></div>
          <div t0TabsPanel id="two" value="two"><div class="h-40">Two</div></div>
        </div>
        <p id="below">Below</p>
      </div>

      <div t0Tabs defaultValue="up" orientation="vertical" class="w-80">
        <div t0TabsList aria-label="Vertical">
          <button t0TabsTab id="tab-up" value="up">Up</button>
          <button t0TabsTab id="tab-down" value="down">Down</button>
        </div>
        <div t0TabsPanel id="up" value="up">Up</div>
        <div t0TabsPanel id="down" value="down">Down</div>
      </div>

      <div t0Tabs defaultValue="small" class="w-80">
        <div t0TabsList aria-label="Auto height">
          <button t0TabsTab id="tab-small" value="small">Small</button>
          <button t0TabsTab id="tab-large" value="large">Large</button>
        </div>
        <div t0AutoSize id="box" class="motion-morph flow-root overflow-y-clip [--motion-duration:var(--motion-duration-moderate)] [--motion-ease:var(--motion-ease-standard)]">
          <div>
            <div t0TabsPanel id="small" value="small"><div class="h-20">Small</div></div>
            <div t0TabsPanel id="large" value="large"><div class="h-60">Large</div></div>
          </div>
        </div>
      </div>

      <div t0Tabs defaultValue="first" class="w-80">
        <div t0TabsList aria-label="Crossfade">
          <button t0TabsTab id="tab-first" value="first">First</button>
          <button t0TabsTab id="tab-second" value="second">Second</button>
        </div>
        <div class="grid *:[grid-area:1/1]">
          <div t0TabsPanel id="first" value="first" class="data-ending-style:block!">First</div>
          <div t0TabsPanel id="second" value="second" class="data-ending-style:block!">Second</div>
        </div>
      </div>

      <div id="scroller" class="w-80 overflow-auto">
        <div t0Tabs defaultValue="near">
          <div t0TabsList aria-label="Clipped">
            <button t0TabsTab value="near">Near</button>
            <button t0TabsTab id="tab-far" value="far">Far</button>
          </div>
          <div class="overflow-x-clip">
            <div t0TabsPanel value="near">Near</div>
            <div t0TabsPanel id="far" value="far">Far</div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
