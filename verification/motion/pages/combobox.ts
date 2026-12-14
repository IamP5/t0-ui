import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { PopupLazy } from '@/lib/popup';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxHighlight,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox/combobox';
import { ComboboxAnimatedChipsDemo } from '../../../projects/docs/src/app/examples/combobox/animated-chips-demo';

// A list with a highlight, its twin without one, `plain-<id>`, whose rows have to look the same, and a list that
// is made when it opens, in another color. The chips are those of the docs demo.
@Component({
  selector: 'app-root',
  imports: [
    Combobox,
    ComboboxAnimatedChipsDemo,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxHighlight,
    ComboboxInput,
    ComboboxInputGroup,
    ComboboxItem,
    ComboboxList,
    PopupLazy,
  ],
  template: `
    <div class="grid grid-cols-[260px_260px_260px] items-start gap-10 p-10 text-start">
      @for (p of ['', 'plain-']; track p) {
        <ng-container t0Combobox defaultValue="lemon" [items]="fruits">
          <div t0ComboboxInputGroup [id]="p + 'field'"><input t0ComboboxInput [attr.aria-label]="p + 'fruit'" /></div>
          <div t0ComboboxContent [id]="p + 'popup'">
            <div t0ComboboxEmpty [id]="p + 'empty'">No fruit found.</div>
            <div t0ComboboxList class="max-h-40" [id]="p + 'list'">
              @if (!p) {
                <span t0ComboboxHighlight id="fill"></span>
              }
              @for (fruit of fruits; track fruit) {
                <div t0ComboboxItem [value]="fruit" [id]="p + fruit">{{ fruit }} <small class="text-muted-foreground">fresh</small></div>
              }
            </div>
          </div>
        </ng-container>
      }
      <ng-container t0Combobox multiple [defaultValue]="['one']">
        <div t0ComboboxInputGroup id="brand-field"><input t0ComboboxInput aria-label="Numbers" /></div>
        <div t0ComboboxContent id="brand-popup">
          <ng-container *t0PopupLazy>
            <div t0ComboboxList id="brand-list" class="[--accent-foreground:var(--primary-foreground)] [--accent:var(--primary)]">
              <span t0ComboboxHighlight id="brand-fill"></span>
              <div t0ComboboxItem value="one" id="one">One</div>
              <div t0ComboboxItem value="two" id="two">Two</div>
              <div t0ComboboxItem value="three" id="three">Three</div>
            </div>
          </ng-container>
        </div>
      </ng-container>
      <docs-combobox-animated-chips-demo id="chips" />
    </div>
  `,
})
export class App {
  protected readonly fruits = ['apple', 'banana', 'cherry', 'fig', 'grape', 'kiwi', 'lemon', 'lime', 'mango', 'orange'];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
