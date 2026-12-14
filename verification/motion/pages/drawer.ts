import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import type { DrawerOptions, SheetPhysics, SnapPoint } from '@ui-sdk/angular/drawer';
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerHandle,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer/drawer';

@Component({
  selector: 'app-root',
  imports: [Drawer, DrawerBackdrop, DrawerClose, DrawerContent, DrawerHandle, DrawerTitle, DrawerTrigger],
  template: `
    <div [attr.data-motion]="around()">
      <ng-container
        t0Drawer
        [side]="side()"
        [driver]="driver()"
        [physics]="physics()"
        [dismissible]="dismissible()"
        [snapPoints]="[0.3, 0.6]"
        [(snapPoint)]="snapPoint"
      >
        <button id="open" t0DrawerTrigger>Open</button>
        <div id="backdrop" t0DrawerBackdrop></div>
        <div id="sheet" t0DrawerContent class="data-[swipe-axis=y]:h-[60vh]">
          <button id="handle" t0DrawerHandle></button>
          <h2 id="title" t0DrawerTitle>Title</h2>
          <button id="close" t0DrawerClose>Close</button>
        </div>
      </ng-container>
    </div>
  `,
})
export class App {
  readonly around = signal<string | null>(null);
  readonly side = signal<DrawerOptions['side']>('bottom');
  readonly driver = signal<DrawerOptions['driver']>('pointer');
  readonly physics = signal<Partial<SheetPhysics> | undefined>(undefined);
  readonly dismissible = signal(true);
  readonly snapPoint = signal<SnapPoint | null>(0.3);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
