import { Directive, computed, input } from '@angular/core';
import {
  Collapsible as CollapsiblePrimitive,
  CollapsiblePanel as CollapsiblePanelPrimitive,
  CollapsibleTrigger as CollapsibleTriggerPrimitive,
} from '@ui-sdk/angular/collapsible';
import type { ClassValue } from 'clsx';
import { ButtonStyle } from '@/components/ui/button/button';
import { override } from '@/lib/utils';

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

// With `class="motion-collapse"` the panel moves its height, and `motion-fade` fades the content with it.
// `motion-fade` alone draws nothing, so a panel without that class opens and closes at once.
@Directive({
  selector: '[t0CollapsiblePanel]',
  hostDirectives: [
    { directive: CollapsiblePanelPrimitive, inputs: ['keepMounted', 'hiddenUntilFound'] },
  ],
  host: { '[class]': 'classes()' },
})
export class CollapsiblePanel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('motion-fade', this.userClass()));
}
