import { Directive, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export type CardSize = 'default' | 'sm';

@Directive({
  selector: '[t0Card]',
  host: { 'data-slot': 'card', '[attr.data-size]': 'size()', '[class]': 'classes()' },
})
export class Card {
  readonly size = input<CardSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-xl bg-card py-(--card-spacing) text-sm text-card-foreground ring-1 ring-foreground/10 [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0CardHeader]',
  host: { 'data-slot': 'card-header', '[class]': 'classes()' },
})
export class CardHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-xl px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0CardTitle]',
  host: { 'data-slot': 'card-title', '[class]': 'classes()' },
})
export class CardTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'font-heading text-base leading-snug font-medium group-data-[size=sm]/card:text-sm',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0CardDescription]',
  host: { 'data-slot': 'card-description', '[class]': 'classes()' },
})
export class CardDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('text-sm text-muted-foreground', this.userClass()));
}

@Directive({
  selector: '[t0CardAction]',
  host: { 'data-slot': 'card-action', '[class]': 'classes()' },
})
export class CardAction {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('col-start-2 row-span-2 row-start-1 self-start justify-self-end', this.userClass()),
  );
}

@Directive({
  selector: '[t0CardContent]',
  host: { 'data-slot': 'card-content', '[class]': 'classes()' },
})
export class CardContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('px-(--card-spacing)', this.userClass()));
}

@Directive({
  selector: '[t0CardFooter]',
  host: { 'data-slot': 'card-footer', '[class]': 'classes()' },
})
export class CardFooter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('flex items-center rounded-b-xl border-t bg-muted/50 p-(--card-spacing)', this.userClass()),
  );
}
