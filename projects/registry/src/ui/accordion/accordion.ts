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

  protected readonly classes = computed(() => override('cn-accordion flex w-full flex-col', this.userClass()));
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

  protected readonly classes = computed(() => override('cn-accordion-item', this.userClass()));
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
      'cn-accordion-trigger group/accordion-trigger relative flex flex-1 items-start justify-between border border-transparent transition-all outline-none aria-disabled:pointer-events-none aria-disabled:opacity-50',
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

  // `motion-collapse` moves the height and has a transition for the opacity. The two states fade the
  // content with it, so the moving edge does not cut through solid text.
  protected readonly classes =
    'cn-accordion-content motion-collapse overflow-hidden data-starting-style:opacity-0 data-ending-style:opacity-0';

  protected readonly innerClasses = computed(() =>
    override(
      'cn-accordion-content-inner [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4',
      this.userClass(),
    ),
  );
}
