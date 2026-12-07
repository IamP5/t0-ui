import { Directive, computed, inject, input } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Input as InputPrimitive, InputGroup as InputGroupPrimitive } from '@ui-sdk/angular/input';
import { Textarea as TextareaPrimitive } from '@ui-sdk/angular/textarea';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonVariant } from '@/components/ui/button/button';
import { FormTouch } from '@/lib/form-touch';
import { cn } from '@/lib/utils';

// The class lists of `t0Input` and `t0Textarea`, which keep theirs inside the part. The spec fails
// when either copy drifts from the part it copies.
const INPUT_CLASSES =
  'h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors duration-motion-effects ease-motion-effects outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40';
const TEXTAREA_CLASSES =
  'flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors duration-motion-effects ease-motion-effects outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40';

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
    cn(
      'group/input-group relative flex h-8 w-full min-w-0 items-center rounded-lg border border-input transition-colors duration-motion-effects ease-motion-effects outline-none in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-disabled:bg-input/50 has-disabled:opacity-50 has-[:is(input,textarea):focus-visible]:border-ring has-[:is(input,textarea):focus-visible]:ring-3 has-[:is(input,textarea):focus-visible]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:ring-3 has-[[data-slot][aria-invalid=true]]:ring-destructive/20 has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>textarea]:h-auto dark:bg-input/30 dark:has-disabled:bg-input/80 dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40 has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pr-1.5 has-[>[data-align=inline-start]]:[&>input]:pl-1.5',
      this.userClass(),
    ),
  );
}

export const inputGroupAddonVariants = cva(
  "flex h-auto cursor-text items-center justify-center gap-2 py-1.5 text-sm font-medium text-muted-foreground select-none group-data-disabled/input-group:opacity-50 [&>kbd]:rounded-[calc(var(--radius)-5px)] [&>svg:not([class*='size-'])]:size-4",
  {
    variants: {
      align: {
        'inline-start': 'order-first pl-2 has-[>button]:ml-[-0.3rem] has-[>kbd]:ml-[-0.15rem]',
        'inline-end': 'order-last pr-2 has-[>button]:mr-[-0.3rem] has-[>kbd]:mr-[-0.15rem]',
        'block-start':
          'order-first w-full justify-start px-2.5 pt-2 group-has-[>input]/input-group:pt-2 [.border-b]:pb-2',
        'block-end':
          'order-last w-full justify-start px-2.5 pb-2 group-has-[>input]/input-group:pb-2 [.border-t]:pt-2',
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
    'data-slot': 'input-group-addon',
    '[attr.data-align]': 'align()',
    '[class]': 'classes()',
  },
})
export class InputGroupAddon {
  readonly align = input<InputGroupAddonAlign>('inline-start');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    cn(inputGroupAddonVariants({ align: this.align() }), this.userClass()),
  );
}

export const inputGroupButtonVariants = cva('flex items-center gap-2 text-sm shadow-none', {
  variants: {
    size: {
      xs: "h-6 gap-1 rounded-[calc(var(--radius)-3px)] px-1.5 [&>svg:not([class*='size-'])]:size-3.5",
      sm: '',
      'icon-xs': 'size-6 rounded-[calc(var(--radius)-3px)] p-0 has-[>svg]:p-0',
      'icon-sm': 'size-8 p-0 has-[>svg]:p-0',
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
    cn(
      buttonVariants({ variant: this.variant(), size: 'default' }),
      inputGroupButtonVariants({ size: this.size() }),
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
    cn(
      "flex items-center gap-2 text-sm text-muted-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
      this.userClass(),
    ),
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
    cn(
      INPUT_CLASSES,
      'flex-1 rounded-none border-0 bg-transparent shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent',
      this.userClass(),
    ),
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
    cn(
      TEXTAREA_CLASSES,
      'flex-1 resize-none rounded-none border-0 bg-transparent py-2 shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent',
      this.userClass(),
    ),
  );
}
