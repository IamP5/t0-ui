import { Component, Directive, booleanAttribute, computed, inject, input } from '@angular/core';
import {
  Resizable as ResizablePrimitive,
  ResizableHandle as ResizableHandlePrimitive,
  ResizablePanel as ResizablePanelPrimitive,
} from '@ui-sdk/angular/resizable';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0Resizable]',
  exportAs: 't0Resizable',
  hostDirectives: [
    {
      directive: ResizablePrimitive,
      inputs: [
        'layout',
        'defaultLayout',
        'orientation',
        'disabled',
        'step',
        'largeStep',
        'autoSaveId',
        'storage',
        'controller',
        'debug',
      ],
      outputs: ['layoutChange', 'beforeLayoutChange', 'layoutCommit'],
    },
  ],
  host: { '[class]': 'classes()' },
})
export class Resizable {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ResizablePrimitive).state;

  protected readonly classes = computed(() =>
    override('flex h-full w-full data-[orientation=vertical]:flex-col', this.userClass()),
  );
}

@Directive({
  selector: '[t0ResizablePanel]',
  exportAs: 't0ResizablePanel',
  hostDirectives: [
    {
      directive: ResizablePanelPrimitive,
      inputs: ['id', 'defaultSize', 'minSize', 'maxSize', 'collapsible', 'collapsedSize'],
    },
  ],
  // shadcn writes no class on the panel. Its primitive, react-resizable-panels' `Panel`, clips with an
  // inline `overflow: hidden`, and ui-sdk's panel does not, so a panel at size 0 would paint its
  // content over its neighbour.
  host: { '[style.overflow]': '"hidden"' },
})
export class ResizablePanel {
  readonly state = inject(ResizablePanelPrimitive).state;
}

@Component({
  selector: '[t0ResizableHandle]',
  exportAs: 't0ResizableHandle',
  hostDirectives: [{ directive: ResizableHandlePrimitive, inputs: ['disabled'] }],
  host: { '[class]': 'classes()' },
  template: `
    @if (withHandle()) {
      <div data-slot="resizable-handle-icon" [class]="gripClasses"></div>
    }
    <ng-content />
  `,
})
export class ResizableHandle {
  readonly withHandle = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ResizableHandlePrimitive).state;

  // ui-sdk sets `data-hovering` in the whole area that grabs the handle, which is wider than the line.
  // The growth is 0 where nothing moves, as it is in `motion-press`, and the color still answers.
  protected readonly gripClasses =
    'cn-resizable-handle-icon z-10 flex shrink-0 motion-effects group-data-hovering/resizable-handle:bg-ring group-data-dragging/resizable-handle:bg-ring group-focus-visible/resizable-handle:bg-ring group-data-hovering/resizable-handle:scale-[calc(1+0.25*var(--motion-intensity)*var(--motion-movement))] group-data-dragging/resizable-handle:scale-[calc(1+0.25*var(--motion-intensity)*var(--motion-movement))]';
  protected readonly classes = computed(() =>
    override(
      'group/resizable-handle relative flex w-px items-center justify-center bg-border ring-offset-background after:absolute after:inset-y-0 after:start-1/2 after:w-1 after:-translate-x-1/2 rtl:after:translate-x-1/2 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=horizontal]:after:start-0 aria-[orientation=horizontal]:after:h-1 aria-[orientation=horizontal]:after:w-full aria-[orientation=horizontal]:after:translate-x-0 rtl:aria-[orientation=horizontal]:after:-translate-x-0 aria-[orientation=horizontal]:after:-translate-y-1/2 [&[aria-orientation=horizontal]>div]:rotate-90',
      this.userClass(),
    ),
  );
}
