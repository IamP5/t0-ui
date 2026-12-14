import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { ExpandableText, ExpandableTextContent, ExpandableTextTrigger } from '@/components/ui/expandable-text/expandable-text';

const LONG =
  'The trail starts behind the station and climbs through a beech forest for the first hour. After the second bridge it leaves the trees and follows the ridge, where the wind is strong in spring. There is water at the hut, and the last bus back leaves at six. Take the path on the left when you come down, because the other one ends at a quarry that is closed on weekdays.';

@Component({
  selector: 'app-root',
  imports: [ExpandableText, ExpandableTextContent, ExpandableTextTrigger],
  template: `
    <div class="flex flex-col items-start gap-8 p-10 text-sm" [style.width.px]="width()">
      <div t0ExpandableText id="root" [(open)]="open" (openChangeComplete)="done.push($event)">
        <p t0ExpandableTextContent id="content">{{ text() }}</p>
        <button t0ExpandableTextTrigger id="trigger"></button>
      </div>
      <p id="below">Below</p>

      <div t0ExpandableText>
        <p t0ExpandableTextContent id="short">It fits.</p>
        <button t0ExpandableTextTrigger id="short-trigger"></button>
      </div>

      <div t0ExpandableText defaultOpen>
        <p t0ExpandableTextContent id="opened">{{ long }}</p>
        <button t0ExpandableTextTrigger id="opened-trigger"></button>
      </div>

      <div t0ExpandableText [lines]="1">
        <div t0ExpandableTextContent id="linked">{{ long }} <span id="target">The end.</span> <a id="link" href="#below">A link</a></div>
        <button t0ExpandableTextTrigger id="linked-trigger"></button>
      </div>

      <div t0ExpandableText [lines]="1">
        <div t0ExpandableTextContent id="parts">
          <div class="flex flex-col gap-3"><p>One line.</p><p id="second">Another line.</p></div>
        </div>
        <button t0ExpandableTextTrigger id="parts-trigger"></button>
      </div>

      <div [hidden]="away()">
        <div t0ExpandableText>
          <p t0ExpandableTextContent id="later">{{ long }}</p>
          <button t0ExpandableTextTrigger id="later-trigger"></button>
        </div>
      </div>
      <div class="h-[3000px]"></div>
    </div>
  `,
})
export class App {
  readonly long = LONG;
  readonly text = signal(LONG);
  readonly width = signal(480);
  readonly open = signal(false);
  readonly away = signal(true);
  readonly done: boolean[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
