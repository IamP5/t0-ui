import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import {
  Popover as PopoverPrimitive,
  PopoverArrow as PopoverArrowPrimitive,
  PopoverClose as PopoverClosePrimitive,
  PopoverContent as PopoverContentPrimitive,
  PopoverDescription as PopoverDescriptionPrimitive,
  PopoverTitle as PopoverTitlePrimitive,
  PopoverTrigger as PopoverTriggerPrimitive,
} from '@ui-sdk/angular/popover';
import type { ClassValue } from 'clsx';
import { ButtonStyle } from '@/components/ui/button/button';
import { POPUP_CONTENT } from '@/lib/popup';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0Popover]',
  hostDirectives: [
    {
      directive: PopoverPrimitive,
      inputs: [
        'open',
        'defaultOpen',
        'modal',
        'openOnHover',
        'delay',
        'closeDelay',
        'presentation',
        'controller',
        'dismissible',
        'container',
        'debug',
      ],
      outputs: [
        'openChange',
        'beforeOpenChange',
        'openChangeComplete',
        'payloadChange',
        'beforePayloadChange',
        'dismissAttempt',
      ],
    },
  ],
})
export class Popover {}

@Directive({
  selector: '[t0PopoverTrigger]',
  hostDirectives: [
    {
      directive: PopoverTriggerPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'payload', 'shortcut', 'controller'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class PopoverTrigger {}

@Directive({
  selector: '[t0PopoverClose]',
  hostDirectives: [
    PopoverClosePrimitive,
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class PopoverClose {}

@Directive({
  selector: '[t0PopoverContent]',
  exportAs: 't0PopoverContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => PopoverContent) }],
  hostDirectives: [
    {
      directive: PopoverContentPrimitive,
      inputs: [
        'side',
        'align',
        'sideOffset',
        'alignOffset',
        'collisionPadding',
        'arrowPadding',
        'anchor',
        'initialFocus',
        'finalFocus',
        'keepMounted',
        'inline',
        'container',
      ],
    },
  ],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class PopoverContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(PopoverContentPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-popover-content w-72 data-[presentation=sheet]:w-auto! data-[presentation=sheet]:rounded-b-none! data-[presentation=sheet]:[--motion-slide-distance:0px] data-[presentation=sheet]:[--motion-zoom-from:1] data-[presentation=sheet]:pb-[max(--spacing(4),env(safe-area-inset-bottom))]! origin-(--transform-origin) outline-hidden',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0PopoverArrow]',
  hostDirectives: [PopoverArrowPrimitive],
  host: { '[class]': 'classes()' },
})
export class PopoverArrow {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'size-2.5 rotate-45 rounded-[2px] border-foreground/10 bg-popover data-[side=bottom]:-top-[5px] data-[side=bottom]:border-t data-[side=bottom]:border-l data-[side=left]:-right-[5px] data-[side=left]:border-t data-[side=left]:border-r data-[side=right]:-left-[5px] data-[side=right]:border-b data-[side=right]:border-l data-[side=top]:-bottom-[5px] data-[side=top]:border-r data-[side=top]:border-b',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0PopoverHeader]',
  host: { 'data-slot': 'popover-header', '[class]': 'classes()' },
})
export class PopoverHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-popover-header', this.userClass()));
}

@Directive({
  selector: '[t0PopoverTitle]',
  hostDirectives: [PopoverTitlePrimitive],
  host: { '[class]': 'classes()' },
})
export class PopoverTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-popover-title', this.userClass()));
}

@Directive({
  selector: '[t0PopoverDescription]',
  hostDirectives: [PopoverDescriptionPrimitive],
  host: { '[class]': 'classes()' },
})
export class PopoverDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-popover-description', this.userClass()));
}
