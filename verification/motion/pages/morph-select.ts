import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';
import { LucideRocket } from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import { MorphSelectContent } from '@/components/ui/morph-select/morph-select';
import { Select, SelectGroup, SelectGroupLabel, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';

@Component({
  selector: 'app-root',
  imports: [LucideRocket, MorphSelectContent, PopupLazy, ReactiveFormsModule, Select, SelectGroup, SelectGroupLabel, SelectItem, SelectTrigger, SelectValue],
  template: `
    <a id="behind" href="#behind" class="absolute start-64 top-12" (click)="log.push('behind')">Behind</a>
    <div class="px-10 text-start" [style.padding-top.px]="top()">
      <ng-container t0Select [(value)]="plan" [(open)]="open" [virtualFocus]="virtual()" [presentation]="presentation()" (openChangeComplete)="log.push($event ? 'opened' : 'closed')">
        <button t0SelectTrigger id="trigger" aria-label="Plan" [style.width]="width()" [class]="look()"><span t0SelectValue id="value"></span></button>
        <div t0MorphSelectContent id="content" [align]="align()" class="w-72">
          <div t0SelectGroup>
            <div t0SelectGroupLabel>Plans</div>
            <div t0SelectItem value="free" label="Free" id="free"><svg lucideRocket></svg>Free <span class="text-muted-foreground">0 a month</span></div>
            <div t0SelectItem value="pro" label="Pro" id="pro">Pro <span class="text-muted-foreground">20 a month</span></div>
            <div t0SelectItem value="scale" label="Scale for larger teams" id="scale">Scale for larger teams</div>
          </div>
        </div>
      </ng-container>
      <ng-container t0Select [formControl]="hour" (openChangeComplete)="log.push('hours')">
        <button t0SelectTrigger id="long-trigger" aria-label="Hour" class="ms-40 w-32"><span t0SelectValue></span></button>
        <div t0MorphSelectContent id="long">
          <ng-container *t0PopupLazy>
            @for (value of hours; track value) {
              <div t0SelectItem [value]="value" [id]="value">{{ value }}</div>
            }
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class App {
  readonly plan = signal('pro');
  readonly open = signal(false);
  readonly virtual = signal(false);
  readonly presentation = signal<'auto' | 'popover'>('auto');
  readonly align = signal<'start' | 'center' | 'end'>('start');
  readonly width = signal('10rem');
  readonly look = signal('');
  readonly top = signal(40);
  readonly hours = Array.from({ length: 40 }, (_, at) => `hour-${at + 1}`);
  readonly hour = new FormControl('hour-30', { nonNullable: true });
  readonly log: string[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
