import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Button } from '@/components/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import {
  QuickLook,
  QuickLookBackdrop,
  QuickLookCard,
  QuickLookClose,
  QuickLookContent,
  QuickLookDescription,
  QuickLookShared,
  QuickLookTitle,
  QuickLookTrigger,
} from '@/components/ui/quick-look/quick-look';

@Component({
  selector: 'app-root',
  imports: [
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    QuickLook,
    QuickLookBackdrop,
    QuickLookCard,
    QuickLookClose,
    QuickLookContent,
    QuickLookDescription,
    QuickLookShared,
    QuickLookTitle,
    QuickLookTrigger,
  ],
  template: `
    <div [style.padding-top.px]="above()" class="flex flex-col items-start gap-6 p-6 pb-300">
      <button id="before">Before</button>
      <div class="grid w-full grid-cols-2 items-start gap-4 sm:grid-cols-3">
        @for (name of names(); track name) {
          <ng-container
            t0QuickLook
            [dismissible]="dismissible()"
            (openChange)="log.push(name + ($event ? ' opens' : ' closes'))"
            (openChangeComplete)="log.push(name + ($event ? ' opened' : ' closed'))"
            (beforeOpenChange)="log.push($event.reason); keeps && $event.reason !== 'trigger-press' && $event.cancel()"
            (dismissAttempt)="log.push('refused ' + $event.reason)"
          >
            <div t0Card t0QuickLookCard [id]="name">
              <div t0QuickLookShared="media" [id]="name + '-media'" class="h-24 bg-linear-to-br from-sky-400 to-rose-500"></div>
              <div t0CardHeader>
                <h3 t0CardTitle [id]="name + '-title'"><button t0QuickLookTrigger [id]="name + '-open'">Place {{ name }}</button></h3>
                <p t0CardDescription t0QuickLookShared="description" [id]="name + '-description'">Two words</p>
                <div t0CardAction>
                  <button [id]="name + '-like'" t0Button variant="ghost" size="icon-sm" aria-label="Like" (click)="log.push(name + ' liked')">+</button>
                </div>
              </div>
            </div>
            <div t0QuickLookBackdrop [id]="name + '-backdrop'"></div>
            <div t0QuickLookContent [id]="name + '-panel'">
              <div t0QuickLookShared="media" [id]="name + '-panel-media'" class="h-48 bg-linear-to-br from-sky-400 to-rose-500"></div>
              <div t0CardHeader>
                <h2 t0QuickLookTitle [id]="name + '-panel-title'">Place {{ name }}</h2>
                <p t0QuickLookDescription [id]="name + '-panel-description'">Two words</p>
              </div>
              <div t0CardContent [id]="name + '-body'">
                @for (line of name === 'b' ? long : short; track $index) {
                  <p class="pb-4">{{ line }}</p>
                }
                <input [id]="name + '-field'" aria-label="Note" />
                <a [id]="name + '-link'" href="#more">More</a>
              </div>
              <div t0CardFooter><button t0QuickLookClose [id]="name + '-done'">Done</button></div>
            </div>
          </ng-container>
        }
      </div>
      <button id="after">After</button>
      <ng-container t0QuickLook [(open)]="held" (openChangeComplete)="log.push('held ' + $event)">
        <div t0Card t0QuickLookCard id="held" class="w-60">
          <div t0CardHeader><h3 t0CardTitle><button t0QuickLookTrigger id="held-open">Held</button></h3></div>
        </div>
        <div t0QuickLookBackdrop></div>
        <div t0QuickLookContent id="held-panel"><div t0CardHeader><h2 t0QuickLookTitle>Held</h2></div></div>
      </ng-container>
    </div>
  `,
})
export class App {
  readonly names = signal(['a', 'b', 'c']);
  readonly above = signal(24);
  readonly held = signal(false);
  readonly dismissible = signal(true);
  keeps = false;
  readonly log: string[] = [];
  protected readonly short = ['One line about the place.', 'And one more line about the place, which is a little longer.'];
  protected readonly long = Array.from({ length: 40 }, (_, index) => `Line ${index} of a long text about the place.`);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
