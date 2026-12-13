import { Directive, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export type MessageAlign = 'start' | 'end';

@Directive({
  selector: '[t0MessageGroup]',
  host: { 'data-slot': 'message-group', '[class]': 'classes()' },
})
export class MessageGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-message-group flex min-w-0 flex-col', this.userClass()));
}

// Angular keeps a static `align="end"` on the element as well as reading it as the input, and a
// div's `align` attribute sets `text-align`. shadcn's part takes `align` out of the props, so the
// host removes the attribute.
@Directive({
  selector: '[t0Message]',
  host: { 'data-slot': 'message', '[attr.data-align]': 'align()', '[attr.align]': 'null', '[class]': 'classes()' },
})
export class Message {
  readonly align = input<MessageAlign>('start');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-message group/message relative flex w-full min-w-0 data-[align=end]:flex-row-reverse',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MessageAvatar]',
  host: { 'data-slot': 'message-avatar', '[class]': 'classes()' },
})
export class MessageAvatar {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-message-avatar flex w-fit shrink-0 items-center justify-center self-end overflow-hidden rounded-full bg-muted',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MessageContent]',
  host: { 'data-slot': 'message-content', '[class]': 'classes()' },
})
export class MessageContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-message-content flex w-full min-w-0 flex-col wrap-break-word',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MessageHeader]',
  host: { 'data-slot': 'message-header', '[class]': 'classes()' },
})
export class MessageHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-message-header flex max-w-full min-w-0 items-center',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MessageFooter]',
  host: { 'data-slot': 'message-footer', '[class]': 'classes()' },
})
export class MessageFooter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-message-footer flex max-w-full min-w-0 items-center group-data-[align=end]/message:justify-end',
      this.userClass(),
    ),
  );
}
