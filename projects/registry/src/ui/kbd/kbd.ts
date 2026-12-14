import { Directive, booleanAttribute, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

@Directive({
  selector: 'kbd[t0Kbd]',
  host: { 'data-slot': 'kbd', '[attr.data-pressed]': "pressed() ? '' : null", '[class]': 'classes()' },
})
export class Kbd {
  // Draws the key held down. The app listens for the key itself.
  readonly pressed = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-kbd pointer-events-none inline-flex items-center justify-center select-none motion-morph [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)] data-pressed:translate-y-[calc(1px*var(--motion-movement))] data-pressed:inset-ring',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'kbd[t0KbdGroup]',
  host: { 'data-slot': 'kbd-group', '[class]': 'classes()' },
})
export class KbdGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-kbd-group inline-flex items-center', this.userClass()));
}
