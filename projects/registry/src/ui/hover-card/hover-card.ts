import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import {
  HoverCard as HoverCardPrimitive,
  HoverCardContent as HoverCardContentPrimitive,
  HoverCardTrigger as HoverCardTriggerPrimitive,
} from '@ui-sdk/angular/hover-card';
import type { ClassValue } from 'clsx';
import { ButtonStyle } from '@/components/ui/button/button';
import { POPUP_CONTENT } from '@/lib/popup';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0HoverCard]',
  hostDirectives: [
    {
      directive: HoverCardPrimitive,
      inputs: ['open', 'defaultOpen', 'delay', 'closeDelay', 'disabled', 'controller', 'container', 'debug'],
      outputs: [
        'openChange',
        'beforeOpenChange',
        'openChangeComplete',
        'payloadChange',
        'beforePayloadChange',
      ],
    },
  ],
})
export class HoverCard {}

@Directive({
  selector: '[t0HoverCardTrigger]',
  hostDirectives: [
    { directive: HoverCardTriggerPrimitive, inputs: ['payload', 'controller'] },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class HoverCardTrigger {}

@Directive({
  selector: '[t0HoverCardContent]',
  exportAs: 't0HoverCardContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => HoverCardContent) }],
  hostDirectives: [
    {
      directive: HoverCardContentPrimitive,
      inputs: [
        'side',
        'align',
        'sideOffset',
        'alignOffset',
        'collisionPadding',
        'arrowPadding',
        'anchor',
        'keepMounted',
        'container',
      ],
    },
  ],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class HoverCardContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(HoverCardContentPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'motion-presence motion-fade motion-zoom motion-slide origin-(--transform-origin) w-64 rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden',
      this.userClass(),
    ),
  );
}
