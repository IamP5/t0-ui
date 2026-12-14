import { Component, Directive, computed, input } from '@angular/core';
import {
  Tabs as TabsPrimitive,
  TabsIndicator as TabsIndicatorPrimitive,
  TabsList as TabsListPrimitive,
  TabsPanel as TabsPanelPrimitive,
  TabsTab as TabsTabPrimitive,
} from '@ui-sdk/angular/tabs';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { cn, override } from '@/lib/utils';

@Directive({
  selector: '[t0Tabs]',
  hostDirectives: [
    {
      directive: TabsPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'orientation',
        'activation',
        'loop',
        'hiddenUntilFound',
        'controller',
      ],
      outputs: ['valueChange', 'beforeValueChange'],
    },
  ],
  host: { '[class]': 'classes()' },
})
export class Tabs {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-tabs group/tabs flex data-[orientation=horizontal]:flex-col', this.userClass()),
  );
}

export const tabsListVariants = cva(
  'cn-tabs-list group/tabs-list relative isolate inline-flex w-fit items-center justify-center text-muted-foreground group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col',
  {
    variants: {
      variant: {
        default: 'bg-muted',
        line: 'gap-1 bg-transparent',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export type TabsListVariants = VariantProps<typeof tabsListVariants>;

const tabsIndicatorVariants = cva(
  'motion-indicator -z-10',
  {
    variants: {
      variant: {
        default:
          'bg-background dark:border dark:border-input dark:bg-input/30',
        line: 'bg-foreground data-[orientation=horizontal]:[--motion-indicator-left:calc(var(--active-tab-left)+1px)] data-[orientation=horizontal]:[--motion-indicator-top:calc(var(--active-tab-top)+var(--active-tab-height)+2px)] data-[orientation=horizontal]:[--motion-indicator-width:calc(var(--active-tab-width)-2px)] data-[orientation=horizontal]:[--motion-indicator-height:2px] data-[orientation=vertical]:[--motion-indicator-left:calc(var(--active-tab-left)+var(--active-tab-width)+1px)] data-[orientation=vertical]:[--motion-indicator-top:calc(var(--active-tab-top)+1px)] data-[orientation=vertical]:[--motion-indicator-width:2px] data-[orientation=vertical]:[--motion-indicator-height:calc(var(--active-tab-height)-2px)]',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

@Component({
  selector: '[t0TabsList]',
  imports: [TabsIndicatorPrimitive],
  hostDirectives: [TabsListPrimitive],
  host: { '[class]': 'classes()', '[attr.data-variant]': 'variant()' },
  template: `<ng-content /><span uiTabsIndicator [class]="indicatorClasses()"></span>`,
})
export class TabsList {
  readonly variant = input<NonNullable<TabsListVariants['variant']>>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(tabsListVariants({ variant: this.variant() }), this.userClass()),
  );
  protected readonly indicatorClasses = computed(() =>
    tabsIndicatorVariants({ variant: this.variant() }),
  );
}

@Directive({
  selector: '[t0TabsTab]',
  hostDirectives: [{ directive: TabsTabPrimitive, inputs: ['value', 'disabled'] }],
  host: { '[class]': 'classes()' },
})
export class TabsTab {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-tabs-trigger relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center whitespace-nowrap text-foreground/60 transition-all group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring data-disabled:pointer-events-none data-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0',
        'cn-tabs-trigger-ui-sdk group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[selected]:bg-transparent dark:group-data-[variant=line]/tabs-list:data-[selected]:border-transparent dark:group-data-[variant=line]/tabs-list:data-[selected]:bg-transparent',
        'data-[selected]:text-foreground dark:data-[selected]:text-foreground',
      ),
      this.userClass(),
    ),
  );
}

// The new panel fades in and slides from the side of its tab. The old one leaves at once, because two
// panels in the flow would push down what is below them. It is `hidden!` so that a display class of an
// app, such as `flex`, does not bring it back.
@Directive({
  selector: '[t0TabsPanel]',
  hostDirectives: [
    { directive: TabsPanelPrimitive, inputs: ['value', 'keepMounted', 'hiddenUntilFound'] },
  ],
  host: { '[class]': 'classes()' },
})
export class TabsPanel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-tabs-content flex-1 outline-none motion-presence motion-fade motion-slide data-ending-style:hidden!',
      this.userClass(),
    ),
  );
}
