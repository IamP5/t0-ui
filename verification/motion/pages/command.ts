import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandHighlight,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command/command';
import { CommandPaletteDemo } from '../../../projects/docs/src/app/examples/command/palette-demo';

// A list with a highlight, its twin without one, `plain-<id>`, whose rows have to look the same, and the palette
// of the docs demo.
@Component({
  selector: 'app-root',
  imports: [
    Command,
    CommandEmpty,
    CommandGroup,
    CommandHighlight,
    CommandInput,
    CommandItem,
    CommandList,
    CommandPaletteDemo,
    CommandShortcut,
  ],
  template: `
    <div class="grid grid-cols-[300px_300px] items-start gap-10 p-10 text-start">
      @for (p of ['', 'plain-']; track p) {
        <div t0Command class="rounded-lg border" [id]="p + 'command'">
          <div t0CommandInput [attr.aria-label]="p + 'Find'" [id]="p + 'field'" placeholder="Find"></div>
          <div t0CommandEmpty [id]="p + 'empty'">Nothing found.</div>
          <div t0CommandList class="max-h-48" [id]="p + 'list'">
            @if (!p) {
              <span t0CommandHighlight id="fill"></span>
            }
            <div t0CommandGroup heading="Files">
              @for (name of names; track name) {
                <div t0CommandItem [value]="name" [disabled]="name === 'save'" [id]="p + name">{{ name }} <span t0CommandShortcut>Alt+{{ name[0] }}</span></div>
              }
            </div>
          </div>
        </div>
      }
      <docs-command-palette-demo id="palette" />
    </div>
  `,
})
export class App {
  protected readonly names = ['new', 'open', 'save', 'rename', 'copy', 'move', 'export', 'print'];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
