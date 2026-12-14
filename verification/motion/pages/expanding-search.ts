import { Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog/dialog';
import { ExpandingSearch, ExpandingSearchInput, ExpandingSearchTrigger } from '@/components/ui/expanding-search/expanding-search';

@Component({
  selector: 'app-root',
  imports: [Dialog, DialogContent, DialogTitle, DialogTrigger, ExpandingSearch, ExpandingSearchInput, ExpandingSearchTrigger],
  template: `
    <div class="flex w-150 flex-col items-start gap-8 p-10">
      <div class="flex items-center gap-4">
        <form t0ExpandingSearch id="first" aria-label="Search" [open]="owned()" (openChange)="change($event)" (submit)="$event.preventDefault(); sent = sent + 1">
          <button t0ExpandingSearchTrigger id="first-icon"><svg class="size-4" /></button>
          <input t0ExpandingSearchInput id="first-field" [(value)]="text" />
          <span id="first-end">End</span>
        </form>
        <button id="after" (click)="pressed = pressed + 1">After the search</button>
      </div>

      <div class="flex w-40 items-center" id="narrow">
        <div t0ExpandingSearch id="tight" aria-label="Tight">
          <button t0ExpandingSearchTrigger id="tight-icon"><svg class="size-4" /></button>
          <input t0ExpandingSearchInput id="tight-field" class="w-screen" />
        </div>
      </div>

      <div class="flex w-80">
        <div t0ExpandingSearch id="end" aria-label="At the end" class="ms-auto">
          <button t0ExpandingSearchTrigger id="end-icon"><svg class="size-4" /></button>
          <input t0ExpandingSearchInput id="end-field" />
        </div>
      </div>

      <div t0ExpandingSearch id="ready" aria-label="Open at first" defaultOpen>
        <button t0ExpandingSearchTrigger><svg class="size-4" /></button>
        <input t0ExpandingSearchInput id="ready-field" />
      </div>

      <div t0Dialog>
        <button t0DialogTrigger id="dialog-open">Open</button>
        <div t0DialogContent>
          <h2 t0DialogTitle>Projects</h2>
          <div t0ExpandingSearch aria-label="In a dialog">
            <button t0ExpandingSearchTrigger id="inside-icon"><svg class="size-4" /></button>
            <input t0ExpandingSearchInput id="inside-field" />
          </div>
        </div>
      </div>
    </div>
  `,
})
export class App {
  readonly text = signal('');
  /** The app owns the first search once this is a boolean. */
  readonly owned = signal<boolean | undefined>(undefined);
  readonly search = viewChild.required(ExpandingSearch);
  readonly opens: boolean[] = [];
  pressed = 0;
  sent = 0;

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  change(open: boolean): void {
    this.opens.push(open);
    if (this.owned() !== undefined) this.owned.set(open);
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
