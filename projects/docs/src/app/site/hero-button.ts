import { Directive, computed, input } from '@angular/core';
import { Button } from '@ui-sdk/angular/button';
import type { ClassValue } from 'clsx';
import { cn } from '@/lib/utils';

// Upstream's section heroes import their Button from `@/styles/radix-luma/ui/button`, not the
// new-york-v4 one the rest of the site uses. These are that button's classes token for token: the
// radix base (registry/bases/radix/ui/button.tsx) with luma's `cn-button*` rules from
// registry/styles/style-luma.css, in that order: base, `cn-button`, size, variant. Site code
// only; the registry button stays nova. ui-sdk's Button rides along so an agent finds each action.
export type HeroButtonVariant = 'default' | 'secondary';
export type HeroButtonSize = 'default' | 'sm';

@Directive({
  selector: 'a[siteHeroButton]',
  hostDirectives: [Button],
  host: { 'data-slot': 'button', '[attr.data-variant]': 'variant()', '[attr.data-size]': 'size()', '[class]': 'classes()' },
})
export class HeroButton {
  readonly variant = input<HeroButtonVariant>('default');
  readonly size = input<HeroButtonSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  protected readonly classes = computed(() =>
    cn(
      'group/button inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-all outline-none select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
      "focus-visible:border-ring focus-visible:ring-ring/30 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 rounded-4xl border border-transparent bg-clip-padding text-sm font-medium focus-visible:ring-3 aria-invalid:ring-3 active:not-aria-[haspopup]:translate-y-px [&_svg:not([class*='size-'])]:size-4",
      this.size() === 'sm'
        ? 'h-8 gap-1 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2'
        : 'h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5',
      this.variant() === 'secondary'
        ? 'bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground'
        : 'bg-primary text-primary-foreground hover:bg-primary/80',
      this.userClass(),
    ),
  );
}
