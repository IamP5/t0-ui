import { Component, Directive, computed, input } from '@angular/core';
import {
  Accordion as AccordionPrimitive,
  AccordionHeader as AccordionHeaderPrimitive,
  AccordionItem as AccordionItemPrimitive,
  AccordionPanel as AccordionPanelPrimitive,
  AccordionTrigger as AccordionTriggerPrimitive,
} from '@ui-sdk/angular/accordion';
import type { ClassValue } from 'clsx';
import { cn } from '@/lib/utils';

@Directive({
  selector: '[t0Accordion]',
  hostDirectives: [
    {
      directive: AccordionPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'multiple',
        'collapsible',
        'disabled',
        'keepMounted',
        'hiddenUntilFound',
        'controller',
      ],
      outputs: ['valueChange', 'beforeValueChange'],
    },
  ],
  host: { '[class]': 'classes()' },
})
export class Accordion {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => cn('flex w-full flex-col', this.userClass()));
}

@Directive({
  selector: '[t0AccordionItem]',
  hostDirectives: [
    {
      directive: AccordionItemPrimitive,
      inputs: ['value', 'disabled'],
      outputs: ['beforeOpenChange', 'openChangeComplete'],
    },
  ],
  host: { '[class]': 'classes()' },
})
export class AccordionItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => cn('not-last:border-b', this.userClass()));
}

@Directive({
  selector: '[t0AccordionHeader]',
  hostDirectives: [AccordionHeaderPrimitive],
  host: { '[class]': 'classes()' },
})
export class AccordionHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => cn('flex', this.userClass()));
}

@Component({
  selector: '[t0AccordionTrigger]',
  hostDirectives: [{ directive: AccordionTriggerPrimitive, inputs: ['disabled'] }],
  host: { '[class]': 'classes()' },
  template: `
    <ng-content />
    <svg data-slot="accordion-trigger-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  `,
})
export class AccordionTrigger {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    cn(
      'relative flex flex-1 items-start justify-between gap-4 rounded-lg border border-transparent py-2.5 text-start text-sm font-medium outline-none hover:underline focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:pointer-events-none aria-disabled:opacity-50 **:data-[slot=accordion-trigger-icon]:pointer-events-none **:data-[slot=accordion-trigger-icon]:size-4 **:data-[slot=accordion-trigger-icon]:shrink-0 **:data-[slot=accordion-trigger-icon]:text-muted-foreground data-open:**:data-[slot=accordion-trigger-icon]:rotate-180',
      this.userClass(),
    ),
  );
}

// Padding lives on an inner element: padding on the panel itself would stop it collapsing to 0.
@Component({
  selector: '[t0AccordionPanel]',
  hostDirectives: [
    { directive: AccordionPanelPrimitive, inputs: ['keepMounted', 'hiddenUntilFound'] },
  ],
  host: { '[class]': 'classes()' },
  template: `<div class="pt-0 pb-2.5"><ng-content /></div>`,
})
export class AccordionPanel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    cn(
      'motion-collapse overflow-hidden text-sm [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4',
      this.userClass(),
    ),
  );
}
