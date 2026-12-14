import { Component, DestroyRef, Directive, ElementRef, computed, inject, input } from '@angular/core';
import {
  FileInput as FileInputPrimitive,
  FileInputDropzone as FileInputDropzonePrimitive,
  FileInputItem as FileInputItemPrimitive,
  FileInputItemRemove as FileInputItemRemovePrimitive,
  FileInputList as FileInputListPrimitive,
  FileInputTrigger as FileInputTriggerPrimitive,
} from '@ui-sdk/angular/file-input';
import type { ClassValue } from 'clsx';
import { Attachment, type AttachmentSize, type AttachmentState } from '@/components/ui/attachment/attachment';
import { ButtonStyle, buttonVariants, type ButtonSize } from '@/components/ui/button/button';
import { FormTouch } from '@/lib/form-touch';
import { Presence } from '@/lib/presence';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0FileInput]',
  exportAs: 't0FileInput',
  hostDirectives: [
    {
      directive: FileInputPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'accept',
        'maxFiles',
        'maxSize',
        'minSize',
        'validate',
        'multiple',
        'directory',
        'capture',
        'name',
        'form',
        'required',
        'disabled',
        'announcement',
        'controller',
        'debug',
      ],
      outputs: ['valueChange', 'beforeValueChange', 'reject'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()', '(focusout)': 'touchWhenFocusLeaves($event)' },
})
export class FileInput {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(FileInputPrimitive).state;

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #touch = inject(FormTouch).touch;

  protected readonly classes = computed(() => override('flex w-full min-w-0 flex-col gap-2', this.userClass()));

  // The file input itself never has focus, so FormTouch's blur never fires on it.
  protected touchWhenFocusLeaves(event: FocusEvent): void {
    if (!(event.relatedTarget instanceof Node && this.#host.contains(event.relatedTarget))) this.#touch.emit();
  }
}

// The zone has the look of an empty state, so the parts of `t0Empty` fit inside it.
@Directive({
  selector: '[t0FileInputDropzone]',
  exportAs: 't0FileInputDropzone',
  hostDirectives: [{ directive: FileInputDropzonePrimitive, inputs: ['target', 'pasteTarget'] }],
  host: {
    '[class]': 'classes()',
    '(animationend)': 'endShake($event)',
  },
})
export class FileInputDropzone {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(FileInputDropzonePrimitive).state;

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly classes = computed(() =>
    override(
      'cn-file-input-dropzone group/file-input-dropzone motion-effects flex w-full min-w-0 flex-col items-center justify-center border text-center text-balance has-aria-invalid:border-destructive data-disabled:opacity-50 data-disabled:[&_[data-slot=file-input-trigger]]:opacity-100 data-drag-accept:border-primary data-drag-accept:bg-muted/50 data-drag-reject:border-destructive data-shake:motion-shake',
      this.userClass(),
    ),
  );

  constructor() {
    const rejects = inject(FileInputPrimitive).reject.subscribe(() => {
      // Reading the layout in between starts a shake again that is still running.
      this.#host.removeAttribute('data-shake');
      void this.#host.offsetWidth;
      this.#host.setAttribute('data-shake', '');
    });
    inject(DestroyRef).onDestroy(() => rejects.unsubscribe());
  }

  protected endShake({ target }: AnimationEvent): void {
    if (target === this.#host) this.#host.removeAttribute('data-shake');
  }
}

@Directive({
  selector: '[t0FileInputDropzoneIcon]',
  host: { 'data-slot': 'file-input-dropzone-icon', 'aria-hidden': 'true', '[class]': 'classes()' },
})
export class FileInputDropzoneIcon {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  // It rises toward files that the zone would take.
  protected readonly classes = computed(() =>
    override(
      'cn-empty-media cn-empty-media-icon motion-follow flex shrink-0 items-center justify-center group-data-drag-accept/file-input-dropzone:[--motion-y:calc(var(--motion-distance-sm)*var(--motion-intensity)*var(--motion-movement)*-1)] [&_svg]:pointer-events-none [&_svg]:shrink-0',
      this.userClass(),
    ),
  );
}

// The look of a button comes from `variant` and `size`, as on every t0 trigger.
@Directive({
  selector: 'button[t0FileInputTrigger]',
  exportAs: 't0FileInputTrigger',
  hostDirectives: [
    FileInputTriggerPrimitive,
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class FileInputTrigger {
  readonly state = inject(FileInputTriggerPrimitive).state;
}

@Directive({
  selector: '[t0FileInputList]',
  exportAs: 't0FileInputList',
  hostDirectives: [FileInputListPrimitive],
  host: { '[class]': 'classes()' },
})
export class FileInputList {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(FileInputListPrimitive).state;

  protected readonly classes = computed(() => override('-my-1 flex w-full min-w-0 flex-col empty:hidden', this.userClass()));
}

// The row is an attachment, so the parts of `t0Attachment` fit inside it. The host folds around it:
// the space between two rows is inside the fold, so a row that leaves takes its space along.
// The user class goes to the attachment, because padding on the host would stop it folding to 0.
@Component({
  selector: '[t0FileInputItem]',
  exportAs: 't0FileInputItem',
  imports: [Attachment],
  hostDirectives: [
    { directive: FileInputItemPrimitive, inputs: ['file'] },
    { directive: Presence, inputs: ['t0Presence: present', 'presenceEnter'], outputs: ['exited'] },
  ],
  host: { '[class]': 'classes' },
  template: `
    <div class="min-h-0 min-w-0 overflow-y-clip">
      <div class="py-1">
        <div t0Attachment [state]="state()" [size]="size()" [class]="attachmentClasses()"><ng-content /></div>
      </div>
    </div>
  `,
})
export class FileInputItem {
  /** How the upload of the file goes, drawn as `t0Attachment` draws it. */
  readonly state = input<AttachmentState>('done');
  readonly size = input<AttachmentSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes =
    'group/file-input-item motion-presence motion-fade motion-morph grid min-w-0 grid-rows-[1fr] outline-none data-ending-style:grid-rows-[0fr] data-starting-style:grid-rows-[0fr]';

  protected readonly attachmentClasses = computed(() =>
    override(
      'w-full group-focus-visible/file-input-item:border-ring group-focus-visible/file-input-item:ring-3 group-focus-visible/file-input-item:ring-ring/50',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'button[t0FileInputItemRemove]',
  exportAs: 't0FileInputItemRemove',
  hostDirectives: [{ directive: FileInputItemRemovePrimitive, inputs: ['file'] }],
  host: { 'data-variant': 'ghost', '[attr.data-size]': 'size()', '[class]': 'classes()' },
})
export class FileInputItemRemove {
  readonly size = input<ButtonSize>('icon-xs');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(FileInputItemRemovePrimitive).state;

  protected readonly classes = computed(() =>
    override(buttonVariants({ variant: 'ghost', size: this.size() }), this.userClass()),
  );
}
