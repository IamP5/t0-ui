import { Directive, computed, inject, input } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Input as InputPrimitive, InputGroup as InputGroupPrimitive } from '@ui-sdk/angular/input';
import { Textarea as TextareaPrimitive } from '@ui-sdk/angular/textarea';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonVariant } from '@/components/ui/button/button';
import { inputClasses } from '@/components/ui/input/input';
import { textareaClasses } from '@/components/ui/textarea/textarea';
import { FormTouch } from '@/lib/form-touch';
import { cn, override } from '@/lib/utils';

// ui-sdk's group focuses its field when its text or an icon is pressed, and sets `data-filled`,
// `data-disabled` and `data-readonly` from the field inside it.
@Directive({
  selector: '[t0InputGroup]',
  exportAs: 't0InputGroup',
  hostDirectives: [{ directive: InputGroupPrimitive, inputs: ['debug'] }],
  host: { '[class]': 'classes()' },
})
export class InputGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(InputGroupPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-input-group group/input-group relative flex w-full min-w-0 items-center duration-motion-effects ease-motion-effects outline-none has-[>textarea]:h-auto',
      this.userClass(),
    ),
  );
}

export const inputGroupAddonVariants = cva(
  'cn-input-group-addon flex cursor-text items-center justify-center select-none',
  {
    variants: {
      align: {
        'inline-start': 'cn-input-group-addon-align-inline-start order-first',
        'inline-end': 'cn-input-group-addon-align-inline-end order-last',
        'block-start': 'cn-input-group-addon-align-block-start order-first w-full justify-start',
        'block-end': 'cn-input-group-addon-align-block-end order-last w-full justify-start',
      },
    },
    defaultVariants: { align: 'inline-start' },
  },
);

export type InputGroupAddonVariants = VariantProps<typeof inputGroupAddonVariants>;
export type InputGroupAddonAlign = NonNullable<InputGroupAddonVariants['align']>;

@Directive({
  selector: '[t0InputGroupAddon]',
  host: {
    role: 'group',
    '[attr.align]': 'null',
    'data-slot': 'input-group-addon',
    '[attr.data-align]': 'align()',
    '[class]': 'classes()',
  },
})
export class InputGroupAddon {
  readonly align = input<InputGroupAddonAlign>('inline-start');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(inputGroupAddonVariants({ align: this.align() }), this.userClass()),
  );
}

export const inputGroupButtonVariants = cva('cn-input-group-button flex items-center shadow-none', {
  variants: {
    size: {
      xs: 'cn-input-group-button-size-xs',
      sm: 'cn-input-group-button-size-sm',
      'icon-xs': 'cn-input-group-button-size-icon-xs',
      'icon-sm': 'cn-input-group-button-size-icon-sm',
    },
  },
  defaultVariants: { size: 'xs' },
});

export type InputGroupButtonVariants = VariantProps<typeof inputGroupButtonVariants>;
export type InputGroupButtonSize = NonNullable<InputGroupButtonVariants['size']>;

@Directive({
  selector: 'button[t0InputGroupButton]',
  exportAs: 't0InputGroupButton',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
})
export class InputGroupButton {
  readonly variant = input<ButtonVariant>('ghost');
  readonly size = input<InputGroupButtonSize>('xs');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      cn(
        buttonVariants({ variant: this.variant(), size: 'default' }),
        inputGroupButtonVariants({ size: this.size() }),
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0InputGroupText]',
  host: { '[class]': 'classes()' },
})
export class InputGroupText {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-input-group-text flex items-center [&_svg]:pointer-events-none', this.userClass()),
  );
}

@Directive({
  selector: 'input[t0InputGroupInput]',
  exportAs: 't0InputGroupInput',
  hostDirectives: [
    {
      directive: InputPrimitive,
      inputs: ['value', 'defaultValue', 'disabled', 'readOnly', 'required', 'controller', 'debug'],
      outputs: ['valueChange', 'beforeValueChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()' },
})
export class InputGroupInput {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(InputPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(inputClasses, 'cn-input-group-input flex-1'), this.userClass()),
  );
}

@Directive({
  selector: 'textarea[t0InputGroupTextarea]',
  exportAs: 't0InputGroupTextarea',
  hostDirectives: [
    {
      directive: TextareaPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'autoResize',
        'submitShortcut',
        'disabled',
        'readOnly',
        'required',
        'controller',
        'debug',
      ],
      outputs: ['submit', 'valueChange', 'beforeValueChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()' },
})
export class InputGroupTextarea {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TextareaPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(textareaClasses, 'cn-input-group-textarea flex-1 resize-none'), this.userClass()),
  );
}
