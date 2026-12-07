import { Component, Directive, computed, inject, input } from '@angular/core';
import {
  Tooltip as TooltipPrimitive,
  TooltipArrow as TooltipArrowPrimitive,
  TooltipContent as TooltipContentPrimitive,
  TooltipTrigger as TooltipTriggerPrimitive,
} from '@ui-sdk/angular/tooltip';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0Tooltip]',
  hostDirectives: [
    {
      directive: TooltipPrimitive,
      inputs: [
        'open',
        'defaultOpen',
        'delay',
        'closeDelay',
        'disabled',
        'toggleable',
        'closeOnPress',
        'type',
        'shortcut',
        'controller',
        'container',
        'debug',
      ],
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
export class Tooltip {}

// Trade-off: no button styling here. ui-sdk lets a tooltip trigger share its element with another
// part, like `<button t0Button t0TooltipTrigger>` or `<button t0MenuTrigger t0TooltipTrigger>`,
// and that part brings the look.
@Directive({
  selector: '[t0TooltipTrigger]',
  hostDirectives: [{ directive: TooltipTriggerPrimitive, inputs: ['payload', 'controller'] }],
})
export class TooltipTrigger {}

@Component({
  selector: '[t0TooltipContent]',
  exportAs: 't0TooltipContent',
  imports: [TooltipArrowPrimitive],
  hostDirectives: [
    {
      directive: TooltipContentPrimitive,
      inputs: [
        'side',
        'align',
        'sideOffset',
        'alignOffset',
        'collisionPadding',
        'arrowPadding',
        'anchor',
        'container',
      ],
    },
  ],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
  template: `
    <ng-content />
    <div uiTooltipArrow class="size-2.5 translate-y-[calc(-50%-2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground data-[side=bottom]:top-1 data-[side=left]:top-1/2! data-[side=left]:-right-1 data-[side=left]:-translate-y-1/2 data-[side=right]:top-1/2! data-[side=right]:-left-1 data-[side=right]:-translate-y-1/2 data-[side=top]:-bottom-2.5"></div>
  `,
})
export class TooltipContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TooltipContentPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'motion-effects motion-zoom motion-slide inline-flex w-fit max-w-xs origin-(--transform-origin) items-center gap-1.5 rounded-md bg-foreground px-3 py-1.5 text-xs text-background has-data-[slot=kbd]:pr-1.5 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-sm',
      this.userClass(),
    ),
  );
}
