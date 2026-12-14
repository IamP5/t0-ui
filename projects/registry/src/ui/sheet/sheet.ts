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

// A sheet opened from inside another one, or from a dialog, has the shade and the blur of that one
// already. A second layer would make the page darker and blur the one under it.
@Directive({
  selector: '[t0SheetBackdrop]',
  hostDirectives: [DialogBackdropPrimitive],
  host: { '[class]': 'classes()' },
})
export class SheetBackdrop {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-sheet-overlay motion-effects fixed inset-0 data-starting-style:opacity-0 data-ending-style:opacity-0 data-nested:opacity-0',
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
    'cn-sheet-close',
  );
  // `motion-slide` reads `data-side` as the side of an anchor and slides toward it. A sheet slides
  // in from its own edge, so each side names its direction. It takes the timing of a morph: a spring
  // that passes its place would pull the sheet off its edge and show the page behind it.
  // A dialog that opens from inside a dialog makes it step back. A sheet rests on its edge, so it
  // gets the shade of the page instead, or the question over it would lie on its own color.
  protected readonly classes = computed(() =>
    override(
      'cn-sheet-content cn-sheet-content-behind motion-presence motion-fade motion-slide [--motion-slide-distance:2.5rem] [--motion-duration:var(--motion-duration-morph)] [--motion-ease:var(--motion-ease-morph)] data-[side=bottom]:motion-slide-from-bottom data-[side=left]:motion-slide-from-left data-[side=right]:motion-slide-from-right data-[side=top]:motion-slide-from-top',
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

  protected readonly classes = computed(() => override('cn-sheet-header flex flex-col', this.userClass()));
}

@Directive({
  selector: '[t0SheetFooter]',
  host: { 'data-slot': 'sheet-footer', '[class]': 'classes()' },
})
export class SheetFooter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-sheet-footer mt-auto flex flex-col', this.userClass()),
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
    override('cn-sheet-title font-heading', this.userClass()),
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
    override('cn-sheet-description', this.userClass()),
  );
}
