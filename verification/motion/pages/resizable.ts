import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Resizable, ResizableHandle, ResizablePanel } from '@/components/ui/resizable/resizable';

// A group across, one down and a disabled one. The grip of each has the id `<group>-grip`.
@Component({
  selector: 'app-root',
  imports: [Resizable, ResizableHandle, ResizablePanel],
  template: `
    <div class="flex w-[480px] flex-col gap-10 p-10">
      <button id="before">Before</button>
      @for (group of groups; track group.id) {
        <div t0Resizable [orientation]="group.orientation" [disabled]="group.id === 'off'" class="h-40 rounded-lg border">
          <div t0ResizablePanel [id]="group.id + '-panel'" [minSize]="20">One</div>
          <div t0ResizableHandle withHandle [id]="group.id" [attr.aria-label]="'Resize ' + group.id"></div>
          <div t0ResizablePanel [minSize]="20">Two</div>
        </div>
      }
    </div>
  `,
})
export class App {
  readonly groups = [
    { id: 'across', orientation: 'horizontal' },
    { id: 'down', orientation: 'vertical' },
    { id: 'off', orientation: 'horizontal' },
  ] as const;

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] }).then(() => {
  for (const id of ['across', 'down', 'off']) document.querySelector(`#${id} [data-slot="resizable-handle-icon"]`)!.id = `${id}-grip`;
});
