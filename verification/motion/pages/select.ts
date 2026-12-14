import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { PopupLazy } from '@/lib/popup';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectHighlight,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { SelectTimeSlotsDemo } from '../../../projects/docs/src/app/examples/select/time-slots-demo';

// A list with the id of its highlight, and its twin without one, `plain-<id>`, whose rows have to look the same.
@Component({
  selector: 'app-root',
  imports: [
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectGroupLabel,
    SelectHighlight,
    SelectItem,
    SelectSeparator,
    SelectTimeSlotsDemo,
    SelectTrigger,
    SelectValue,
  ],
  template: `
    <div class="grid grid-cols-[260px_260px_260px] items-start gap-10 p-10 text-start">
      @for (p of ['', 'plain-']; track p) {
        <ng-container t0Select defaultValue="grape" [virtualFocus]="virtual()">
          <button t0SelectTrigger class="w-52" [id]="p + 'trigger'" [attr.aria-label]="p + 'fruit'"><span t0SelectValue></span></button>
          <div t0SelectContent [class.max-h-28!]="short()" [id]="p + 'list'">
            @if (!p) {
              <span t0SelectHighlight id="fill"></span>
            }
            <div t0SelectGroup>
              <div t0SelectGroupLabel>Fruits</div>
              <div t0SelectItem value="apple" [id]="p + 'apple'">Apple</div>
              <div t0SelectItem value="banana" [id]="p + 'banana'">Banana <small class="text-muted-foreground">ripe</small></div>
              <div t0SelectItem value="fig" disabled [id]="p + 'fig'">Fig</div>
              <div t0SelectItem value="grape" [id]="p + 'grape'">Grape</div>
            </div>
            <div t0SelectSeparator></div>
            <div t0SelectGroup>
              <div t0SelectGroupLabel>Vegetables</div>
              <div t0SelectItem value="carrot" [id]="p + 'carrot'">Carrot</div>
              <div t0SelectItem value="leek" [id]="p + 'leek'">Leek</div>
            </div>
          </div>
        </ng-container>
      }
      <ng-container t0Select multiple [defaultValue]="['one']">
        <button t0SelectTrigger id="brand-trigger" aria-label="Numbers" class="[&>svg:last-child]:motion-morph data-open:[&>svg:last-child]:rotate-180"><span t0SelectValue></span></button>
        <div t0SelectContent id="brand-list" class="[--accent-foreground:var(--primary-foreground)] [--accent:var(--primary)]">
          <ng-container *t0PopupLazy>
            <span t0SelectHighlight id="brand-fill"></span>
            <div t0SelectItem value="one" id="one">One</div>
            <div t0SelectItem value="two" id="two">Two</div>
            <div t0SelectItem value="three" id="three">Three</div>
          </ng-container>
        </div>
      </ng-container>
      <docs-select-time-slots-demo id="slots" />
    </div>
  `,
})
export class App {
  readonly short = signal(false);
  readonly virtual = signal(false);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
