import { Component, Directive, ElementRef, computed, inject, input } from '@angular/core';
import { LucideEye, LucideEyeOff } from '@lucide/angular';
import {
  PasswordInput as PasswordInputPrimitive,
  PasswordInputControl as PasswordInputControlPrimitive,
  PasswordInputToggle as PasswordInputTogglePrimitive,
} from '@ui-sdk/angular/password-input';
import type { ClassValue } from 'clsx';
import { buttonVariants } from '@/components/ui/button/button';
import { inputClasses } from '@/components/ui/input/input';
import { inputGroupButtonVariants } from '@/components/ui/input-group/input-group';
import { FormTouch } from '@/lib/form-touch';
import { cn, override } from '@/lib/utils';

@Directive({
  selector: '[t0PasswordInput]',
  exportAs: 't0PasswordInput',
  hostDirectives: [
    {
      directive: PasswordInputPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'visible',
        'defaultVisible',
        'autoComplete',
        'name',
        'form',
        'required',
        'disabled',
        'readOnly',
        'controller',
        'debug',
      ],
      outputs: ['valueChange', 'beforeValueChange', 'visibleChange', 'beforeVisibleChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()', '(focusout)': 'touchWhenFocusLeaves($event)' },
})
export class PasswordInput {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(PasswordInputPrimitive).state;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly touch = inject(FormTouch).touch;

  protected readonly classes = computed(() =>
    override(
      'cn-input-group group/input-group relative flex w-full min-w-0 items-center duration-motion-effects ease-motion-effects outline-none',
      this.userClass(),
    ),
  );

  // The root never has focus, so FormTouch's blur never fires on it.
  protected touchWhenFocusLeaves(event: FocusEvent) {
    if (!(event.relatedTarget instanceof Node && this.host.contains(event.relatedTarget))) this.touch.emit();
  }
}

// Edge draws a reveal button of its own, so it is hidden.
@Directive({
  selector: 'input[t0PasswordInputControl]',
  exportAs: 't0PasswordInputControl',
  hostDirectives: [PasswordInputControlPrimitive],
  host: { '[class]': 'classes()' },
})
export class PasswordInputControl {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(PasswordInputControlPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      cn(inputClasses, 'cn-input-group-input flex-1 not-last:pe-1.5 [&::-ms-reveal]:hidden'),
      this.userClass(),
    ),
  );
}

// The name stays "Show password" in both states, because `aria-pressed` says which one it is. Write an
// `aria-label` on the button to replace it.
@Component({
  selector: 'button[t0PasswordInputToggle]',
  exportAs: 't0PasswordInputToggle',
  imports: [LucideEye, LucideEyeOff],
  hostDirectives: [PasswordInputTogglePrimitive],
  host: { 'aria-label': 'Show password', '[class]': 'classes()' },
  template: `
    <ng-content>
      <span class="motion-swap">
        <svg lucideEye [attr.data-swap]="state().visible ? 'out' : null" />
        <svg lucideEyeOff [attr.data-swap]="state().visible ? null : 'out'" />
      </span>
    </ng-content>
  `,
})
export class PasswordInputToggle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(PasswordInputTogglePrimitive).state;

  protected readonly classes = computed(() =>
    override(
      cn(
        buttonVariants({ variant: 'ghost', size: 'default' }),
        inputGroupButtonVariants({ size: 'icon-xs' }),
        'cn-password-input-toggle',
      ),
      this.userClass(),
    ),
  );
}
