import {
  Component,
  Directive,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
} from '@angular/core';
import { LucideX } from '@lucide/angular';
import {
  Dialog as DialogPrimitive,
  DialogBackdrop as DialogBackdropPrimitive,
  DialogClose as DialogClosePrimitive,
  DialogContent as DialogContentPrimitive,
  DialogDescription as DialogDescriptionPrimitive,
  DialogTitle as DialogTitlePrimitive,
  DialogTrigger as DialogTriggerPrimitive,
} from '@ui-sdk/angular/dialog';
import type { ClassValue } from 'clsx';
import { ButtonStyle, buttonVariants } from '@/components/ui/button/button';
import { POPUP_CONTENT } from '@/lib/popup';
import { cn, override } from '@/lib/utils';

export type SheetSide = 'top' | 'right' | 'bottom' | 'left';

@Directive({
  selector: '[t0Sheet]',
  hostDirectives: [
    {
      directive: DialogPrimitive,
      inputs: [
        'open',
        'defaultOpen',
        'modal',
        'closeOnOutsidePress',
        'dismissible',
        'persistentElements',
        'pendingAnnouncement',
        'presentation',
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
        'dismissAttempt',
      ],
    },
  ],
})
export class Sheet {}

@Directive({
  selector: '[t0SheetTrigger]',
  hostDirectives: [
    {
      directive: DialogTriggerPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'payload', 'shortcut', 'controller'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class SheetTrigger {}

@Directive({
  selector: '[t0SheetClose]',
  hostDirectives: [
    { directive: DialogClosePrimitive, inputs: ['value'], outputs: ['action'] },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class SheetClose {}

@Directive({
  selector: '[t0SheetBackdrop]',
  hostDirectives: [DialogBackdropPrimitive],
  host: { '[class]': 'classes()' },
})
export class SheetBackdrop {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'motion-effects fixed inset-0 bg-black/10 supports-backdrop-filter:backdrop-blur-xs data-starting-style:opacity-0 data-ending-style:opacity-0',
      this.userClass(),
    ),
  );
}

// Trade-off: this is ui-sdk's non-`*` form, so closed content stays in the page, hidden, like
// `keepMounted`. On the `*` form the host is an <ng-template>, which a class binding can't style.
@Component({
  selector: '[t0SheetContent]',
  exportAs: 't0SheetContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => SheetContent) }],
  imports: [DialogClosePrimitive, LucideX],
  hostDirectives: [
    {
      directive: DialogContentPrimitive,
      inputs: ['initialFocus', 'finalFocus', 'keepMounted', 'inline', 'container'],
    },
  ],
  host: { '[class]': 'classes()', '[attr.data-side]': 'side()' },
  template: `
    <ng-content />
    @if (showCloseButton()) {
      <button uiDialogClose [class]="closeClasses">
        <svg lucideX />
        <span class="sr-only">{{ closeLabel() }}</span>
      </button>
    }
  `,
})
export class SheetContent {
  readonly side = input<SheetSide>('right');
  readonly showCloseButton = input(true, { transform: booleanAttribute });
  readonly closeLabel = input('Close');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(DialogContentPrimitive).state;

  protected readonly closeClasses = cn(
    buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
    'absolute top-3 end-3',
  );
  // `motion-slide` reads `data-side` as the side of an anchor and slides toward it. A sheet slides
  // in from its own edge, so each side names its direction.
  protected readonly classes = computed(() =>
    override(
      'motion-presence motion-fade motion-slide fixed flex flex-col gap-4 bg-popover bg-clip-padding text-sm text-popover-foreground shadow-lg [--motion-slide-distance:2.5rem] data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=bottom]:motion-slide-from-bottom data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-e data-[side=left]:motion-slide-from-left data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-s data-[side=right]:motion-slide-from-right data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=top]:motion-slide-from-top data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0SheetHeader]',
  host: { 'data-slot': 'sheet-header', '[class]': 'classes()' },
})
export class SheetHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('flex flex-col gap-0.5 p-4', this.userClass()));
}

@Directive({
  selector: '[t0SheetFooter]',
  host: { 'data-slot': 'sheet-footer', '[class]': 'classes()' },
})
export class SheetFooter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('mt-auto flex flex-col gap-2 p-4', this.userClass()),
  );
}

@Directive({
  selector: '[t0SheetTitle]',
  hostDirectives: [DialogTitlePrimitive],
  host: { '[class]': 'classes()' },
})
export class SheetTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('font-heading text-base font-medium text-foreground', this.userClass()),
  );
}

@Directive({
  selector: '[t0SheetDescription]',
  hostDirectives: [DialogDescriptionPrimitive],
  host: { '[class]': 'classes()' },
})
export class SheetDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('text-sm text-muted-foreground', this.userClass()),
  );
}
