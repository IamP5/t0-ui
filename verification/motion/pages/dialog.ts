import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Dialog, DialogBackdrop, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog/dialog';
import { DialogMorphDemo } from '../../../projects/docs/src/app/examples/dialog/morph-demo';

@Component({
  selector: 'app-root',
  imports: [Dialog, DialogBackdrop, DialogContent, DialogMorphDemo, DialogTitle, DialogTrigger],
  template: `
    <ng-container t0Dialog>
      <button id="open-1" t0DialogTrigger>One</button>
      <div t0DialogBackdrop></div>
      <div id="one" t0DialogContent>
        <h2 t0DialogTitle>One</h2>
        <p class="h-60">The first dialog.</p>
        <ng-container t0Dialog>
          <button id="open-2" t0DialogTrigger>Two</button>
          <div id="shade" t0DialogBackdrop></div>
          <div id="two" t0DialogContent>
            <h2 t0DialogTitle>Two</h2>
            <ng-container t0Dialog>
              <button id="open-3" t0DialogTrigger>Three</button>
              <div id="three" t0DialogContent><h2 t0DialogTitle>Three</h2></div>
            </ng-container>
          </div>
        </ng-container>
      </div>
    </ng-container>
    <docs-dialog-morph-demo />
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
