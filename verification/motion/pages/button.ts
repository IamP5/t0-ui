import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { LucideDownload } from '@lucide/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Button } from '@/components/ui/button/button';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'app-root',
  imports: [Button, LucideDownload, Menu, MenuContent, MenuItem, MenuTrigger, Popover, PopoverContent, PopoverTrigger, Spinner],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <button id="text" t0Button (action)="$event.waitUntil(request())">
        <span class="motion-swap">
          <span id="text-idle" data-show="idle">Save</span>
          <span id="text-pending" data-show="pending">Saving all the changes</span>
        </span>
      </button>
      <button id="icon" t0Button variant="outline" (action)="$event.waitUntil(request())">
        <span class="motion-swap" data-icon="inline-start">
          <svg id="icon-idle" lucideDownload data-show="idle" />
          <svg id="icon-pending" t0Spinner data-show="pending" aria-hidden="true" />
        </span>
        <span id="icon-label">Download</span>
      </button>
      @for (size of sizes; track size) {
        <button [id]="size" t0Button [size]="size" (action)="$event.waitUntil(request())">
          <span class="motion-swap gap-[inherit]">
            <span data-show="idle">Publish</span>
            <span [id]="size + '-pending'" data-show="pending" class="inline-flex items-center gap-[inherit]"><svg t0Spinner aria-hidden="true" /><span>Publishing</span></span>
          </span>
        </button>
      }
      <button id="bare" t0Button (action)="$event.waitUntil(request())">
        <span id="bare-idle" data-show="idle">Send</span>
        <span id="bare-pending" data-show="pending">Sending all the files</span>
      </button>
      <ng-container t0Menu>
        <button id="menu" t0MenuTrigger variant="outline">Open the menu</button>
        <div id="menu-popup" t0MenuContent><div t0MenuItem value="one">One</div></div>
      </ng-container>
      <ng-container t0Popover>
        <button id="popover" t0PopoverTrigger variant="outline">Open the popover</button>
        <div id="popover-popup" t0PopoverContent aria-label="Note">A note</div>
      </ng-container>
      <button id="plain" t0Button>Plain</button>
    </div>
  `,
})
export class App {
  readonly sizes = ['default', 'xs'] as const;
  readonly agent = createAgent();
  settle: () => void = () => {};

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  protected request(): Promise<void> {
    return new Promise((resolve) => (this.settle = resolve));
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
