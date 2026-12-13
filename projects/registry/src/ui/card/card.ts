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
      'cn-card group/card flex flex-col',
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
      'cn-card-header group/card-header @container/card-header grid auto-rows-min items-start has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto]',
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
      'cn-card-title font-heading',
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

  protected readonly classes = computed(() => override('cn-card-description', this.userClass()));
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

  protected readonly classes = computed(() => override('cn-card-content', this.userClass()));
}

@Directive({
  selector: '[t0CardFooter]',
  host: { 'data-slot': 'card-footer', '[class]': 'classes()' },
})
export class CardFooter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-card-footer flex items-center', this.userClass()),
  );
}
