import { Directive } from '@angular/core';
import {
  Collapsible as CollapsiblePrimitive,
  CollapsiblePanel as CollapsiblePanelPrimitive,
  CollapsibleTrigger as CollapsibleTriggerPrimitive,
} from '@ui-sdk/angular/collapsible';
import { ButtonStyle } from '@/components/ui/button/button';

@Directive({
  selector: '[t0Collapsible]',
  hostDirectives: [
    {
      directive: CollapsiblePrimitive,
      inputs: ['open', 'defaultOpen', 'disabled', 'controller'],
      outputs: ['openChange', 'beforeOpenChange', 'openChangeComplete'],
    },
  ],
})
export class Collapsible {}

@Directive({
  selector: '[t0CollapsibleTrigger]',
  hostDirectives: [
    CollapsibleTriggerPrimitive,
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class CollapsibleTrigger {}

@Directive({
  selector: '[t0CollapsiblePanel]',
  hostDirectives: [
    { directive: CollapsiblePanelPrimitive, inputs: ['keepMounted', 'hiddenUntilFound'] },
  ],
})
export class CollapsiblePanel {}
