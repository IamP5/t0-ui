import { Component, Directive, computed, input } from '@angular/core';
import { LucideChevronDown, LucideChevronUp } from '@lucide/angular';
import {
  Accordion as AccordionPrimitive,
  AccordionHeader as AccordionHeaderPrimitive,
  AccordionItem as AccordionItemPrimitive,
  AccordionPanel as AccordionPanelPrimitive,
  AccordionTrigger as AccordionTriggerPrimitive,
} from '@ui-sdk/angular/accordion';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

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

  protected readonly classes = computed(() => override('flex w-full flex-col', this.userClass()));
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

  protected readonly classes = computed(() => override('not-last:border-b', this.userClass()));
}

@Directive({
  selector: '[t0AccordionHeader]',
  hostDirectives: [AccordionHeaderPrimitive],
  host: { '[class]': 'classes()' },
})
export class AccordionHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('flex', this.userClass()));
}

@Component({
  selector: '[t0AccordionTrigger]',
  imports: [LucideChevronDown, LucideChevronUp],
  hostDirectives: [{ directive: AccordionTriggerPrimitive, inputs: ['disabled'] }],
  host: { '[class]': 'classes()' },
  template: `
    <ng-content />
    <svg lucideChevronDown data-slot="accordion-trigger-icon" class="pointer-events-none shrink-0 group-aria-expanded/accordion-trigger:hidden" />
    <svg lucideChevronUp data-slot="accordion-trigger-icon" class="pointer-events-none hidden shrink-0 group-aria-expanded/accordion-trigger:inline" />
  `,
})
export class AccordionTrigger {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'group/accordion-trigger relative flex flex-1 items-start justify-between rounded-lg border border-transparent py-2.5 text-start text-sm font-medium transition-all outline-none hover:underline focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:after:border-ring aria-disabled:pointer-events-none aria-disabled:opacity-50 **:data-[slot=accordion-trigger-icon]:ms-auto **:data-[slot=accordion-trigger-icon]:size-4 **:data-[slot=accordion-trigger-icon]:text-muted-foreground',
      this.userClass(),
    ),
  );
}

// The user class goes to the inner element, as in shadcn: padding on the panel would stop it collapsing to 0.
@Component({
  selector: '[t0AccordionPanel]',
  hostDirectives: [
    { directive: AccordionPanelPrimitive, inputs: ['keepMounted', 'hiddenUntilFound'] },
  ],
  host: { '[class]': 'classes' },
  template: `<div [class]="innerClasses()"><ng-content /></div>`,
})
export class AccordionPanel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = 'motion-collapse overflow-hidden text-sm';

  protected readonly innerClasses = computed(() =>
    override(
      'pt-0 pb-2.5 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4',
      this.userClass(),
    ),
  );
}
