import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'app-root',
  imports: [ActionSwap, ActionSwapItem, Button],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <button id="button" t0Button>
        <span id="swap" t0ActionSwap [value]="state()">
          <span id="short" t0ActionSwapItem value="short"><svg class="size-4"></svg><span>Save</span></span>
          <span id="long" t0ActionSwapItem value="long">Saving all the changes</span>
        </span>
      </button>
      <button id="small" t0Button size="xs">
        <span t0ActionSwap [value]="state()">
          <span id="small-short" t0ActionSwapItem value="short"><svg class="size-3"></svg><span>Save</span></span>
          <span t0ActionSwapItem value="long">Saving all the changes</span>
        </span>
      </button>
      <div id="tall" t0ActionSwap [value]="state()">
        <span t0ActionSwapItem value="short">One line</span>
        <span id="tall-long" t0ActionSwapItem value="long" class="flex-col"><span>Two lines</span><span>of text</span></span>
      </div>
      <div id="wide" t0ActionSwap [value]="state()" class="w-96 justify-items-start">
        <span id="wide-short" t0ActionSwapItem value="short">Save</span>
        <span id="wide-long" t0ActionSwapItem value="long">Saving all the changes</span>
      </div>
      <div id="stable" t0ActionSwap [value]="state()" stable>
        <span id="stable-short" t0ActionSwapItem value="short">Save</span>
        <span id="stable-long" t0ActionSwapItem value="long">Saving all the changes</span>
      </div>
      <p id="line">Before <span id="inline" t0ActionSwap [value]="state()"><span t0ActionSwapItem value="short" id="word">gypsum</span></span></p>
      <div t0ActionSwap [value]="step()">
        <span t0ActionSwapItem value="ask"><button id="delete" (click)="step.set('sure')">Delete</button></span>
        <span t0ActionSwapItem value="sure">
          <button id="cancel" (click)="step.set('ask')">Cancel</button>
          <button id="confirm" (click)="step.set('done')">Yes, delete</button>
        </span>
        <span id="done" t0ActionSwapItem value="done">Deleted</span>
      </div>
      <button id="after">After</button>
    </div>
  `,
})
export class App {
  readonly state = signal('short');
  readonly step = signal('ask');

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
