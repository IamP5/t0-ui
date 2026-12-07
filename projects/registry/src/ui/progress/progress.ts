import { Component, Directive, computed, inject, input } from '@angular/core';
import {
  Progress as ProgressPrimitive,
  ProgressIndicator as ProgressIndicatorPrimitive,
  ProgressLabel as ProgressLabelPrimitive,
  ProgressTrack as ProgressTrackPrimitive,
  ProgressValue as ProgressValuePrimitive,
} from '@ui-sdk/angular/progress';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0ProgressIndicator]',
  hostDirectives: [ProgressIndicatorPrimitive],
  host: { '[class]': 'classes()' },
})
export class ProgressIndicator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(ProgressIndicatorPrimitive).state;

  protected readonly classes = computed(() => override('h-full bg-primary transition-all', this.userClass()));
}

@Directive({
  selector: '[t0ProgressTrack]',
  hostDirectives: [ProgressTrackPrimitive],
  host: { '[class]': 'classes()' },
})
export class ProgressTrack {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(ProgressTrackPrimitive).state;

  protected readonly classes = computed(() =>
    override('relative flex h-1 w-full items-center overflow-x-hidden rounded-full bg-muted', this.userClass()),
  );
}

@Directive({
  selector: '[t0ProgressLabel]',
  hostDirectives: [ProgressLabelPrimitive],
  host: { '[class]': 'classes()' },
})
export class ProgressLabel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(ProgressLabelPrimitive).state;

  protected readonly classes = computed(() => override('text-sm font-medium', this.userClass()));
}

@Directive({
  selector: '[t0ProgressValue]',
  exportAs: 't0ProgressValue',
  hostDirectives: [ProgressValuePrimitive],
  host: { '[class]': 'classes()' },
})
export class ProgressValue {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(ProgressValuePrimitive).state;

  protected readonly classes = computed(() =>
    override('ml-auto text-sm text-muted-foreground tabular-nums', this.userClass()),
  );
}

@Component({
  selector: '[t0Progress]',
  exportAs: 't0Progress',
  imports: [ProgressIndicator, ProgressTrack],
  hostDirectives: [
    {
      directive: ProgressPrimitive,
      inputs: ['value', 'min', 'max', 'format', 'locale', 'getValueLabel', 'debug'],
    },
  ],
  host: { '[class]': 'classes()' },
  template: `<ng-content /><div t0ProgressTrack><div t0ProgressIndicator></div></div>`,
})
export class Progress {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(ProgressPrimitive).state;

  protected readonly classes = computed(() => override('flex flex-wrap gap-3', this.userClass()));
}
