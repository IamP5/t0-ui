import { Component, ViewEncapsulation } from '@angular/core';
import { AnalyticsCard } from '@/blocks/preview/cards/analytics-card';
import { UiElements } from '@/blocks/preview/cards/ui-elements';
import { AccountAccess } from '@/blocks/preview-02/cards/account-access';
import { ClaimableBalance } from '@/blocks/preview-02/cards/claimable-balance';
import { ContributionHistory } from '@/blocks/preview-02/cards/contribution-history';
import { DividendIncome } from '@/blocks/preview-02/cards/dividend-income';
import { EmptyDistributeTrack } from '@/blocks/preview-02/cards/empty-distribute-track';
import { NewMilestone } from '@/blocks/preview-02/cards/new-milestone';
import { NotificationSettings } from '@/blocks/preview-02/cards/notification-settings';
import { Payments } from '@/blocks/preview-02/cards/payments';
import { PayoutThreshold } from '@/blocks/preview-02/cards/payout-threshold';
import { PowerUsage } from '@/blocks/preview-02/cards/power-usage';
import { QrConnect } from '@/blocks/preview-02/cards/qr-connect';
import { SidebarNav } from '@/blocks/preview-02/cards/sidebar-nav';
import { MessageScrollerDemo } from '../../examples/message-scroller-demo';
import { styleLayer } from '../style-layer';
import { STYLE_RHEA, readStyleRhea } from '../style-rhea';
import { LandingSavingsTargets } from './savings-targets';

// Upstream's CardsDemo, app/(app)/(root)/cards/index.tsx: the same wrapper, grid, columns and fades,
// class for class. Upstream draws its own copies of the cards in the rhea style. These are the
// registry's preview and preview-02 cards under the same names, but for Savings Targets, which is
// the landing's own one-card form. The registry's cards are nova, so the wrapper also takes the
// class of the rhea stylesheet, which style-rhea.ts loads, and is hidden until its rules are in.
// The skeleton rails upstream adds from 2200px are not drawn: the registry has no skeleton cards.
//
// Upstream's wrapper takes theme-neutral from app/legacy-themes.css. Here that file is theme-classes.css,
// which loads with the ThemeSelector of /examples only, so the landing carries its own copy of the
// neutral rule: the grey charts and primary of upstream's cards. landing.spec.ts checks the copy against
// theme-classes.css.
export const NEUTRAL_THEME = `
.theme-neutral {
  --foreground: oklch(0.145 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --chart-1: oklch(0.87 0 0);
  --chart-2: oklch(0.556 0 0);
  --chart-3: oklch(0.439 0 0);
  --chart-4: oklch(0.371 0 0);
  --chart-5: oklch(0.269 0 0);
  --sidebar-foreground: oklch(0.145 0 0);
}

.dark .theme-neutral {
  --foreground: oklch(0.985 0 0);
  --card-foreground: oklch(0.985 0 0);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.922 0 0);
  --accent: oklch(0.269 0 0);
  --chart-1: oklch(0.87 0 0);
  --chart-2: oklch(0.556 0 0);
  --chart-3: oklch(0.439 0 0);
  --chart-4: oklch(0.371 0 0);
  --chart-5: oklch(0.269 0 0);
  --sidebar-foreground: oklch(0.985 0 0);
  --sidebar-ring: oklch(0.556 0 0);
}
`;

@Component({
  selector: 'docs-cards-demo',
  imports: [
    AccountAccess,
    AnalyticsCard,
    ClaimableBalance,
    ContributionHistory,
    DividendIncome,
    EmptyDistributeTrack,
    LandingSavingsTargets,
    MessageScrollerDemo,
    NewMilestone,
    NotificationSettings,
    Payments,
    PayoutThreshold,
    PowerUsage,
    QrConnect,
    SidebarNav,
    UiElements,
  ],
  encapsulation: ViewEncapsulation.None,
  styles: NEUTRAL_THEME,
  host: {
    'data-slot': 'demo',
    '[class]': 'rhea',
    '[style.visibility]': 'loading() ? "hidden" : null',
    class:
      'theme-neutral relative flex w-full max-w-none flex-col gap-(--gap) overflow-hidden bg-muted p-12 pb-0! [--gap:--spacing(8)] 3xl:[--gap:--spacing(8)] min-[1900px]:p-12 min-[1900px]:[--gap:--spacing(10)]! lg:p-6 lg:[--gap:--spacing(6)] dark:bg-background',
  },
  // A card's host element is the flex item here, so the first column's `items-start` would shrink
  // it to its content: those three take `w-full`, which upstream's cards get from `**:data-[slot=card]:w-full`.
  template: `
    <div
      class="relative z-10 mx-auto grid gap-(--gap) **:data-[slot=card]:w-full min-[1400px]:grid-cols-4! min-[1900px]:grid-cols-5! md:max-w-3xl md:grid-cols-2 lg:max-w-none lg:grid-cols-3 xl:max-w-[1600px] 2xl:max-w-[1900px]"
    >
      <div class="flex flex-col items-start gap-(--gap)">
        <t0-ui-elements class="w-full" />
        <t0-sidebar-nav class="w-full" />
        <docs-landing-savings-targets class="w-full" />
      </div>
      <div class="hidden flex-col gap-(--gap) lg:flex">
        <t0-contribution-history />
        <t0-claimable-balance />
        <t0-dividend-income />
      </div>
      <div class="hidden flex-col gap-(--gap) min-[1400px]:flex">
        <t0-new-milestone />
        <t0-payout-threshold />
        <t0-account-access />
      </div>
      <div class="hidden flex-col gap-(--gap) md:flex">
        <t0-qr-connect />
        <div class="**:[.text-center.text-xs]:hidden">
          <docs-message-scroller-demo />
        </div>
        <t0-payments />
      </div>
      <div class="hidden flex-col gap-(--gap) min-[1900px]:flex">
        <t0-empty-distribute-track />
        <t0-analytics-card />
        <t0-notification-settings />
        <t0-power-usage />
      </div>
    </div>
    <div class="absolute inset-x-0 top-0 z-1 h-120 bg-linear-to-b from-background via-muted to-transparent dark:hidden"></div>
    <div
      class="absolute inset-x-0 bottom-0 z-20 h-48 bg-linear-to-t from-background via-muted/80 to-transparent lg:h-80 xl:h-64 dark:via-background/80"
    ></div>
  `,
})
export class CardsDemo {
  protected readonly rhea = STYLE_RHEA;
  protected readonly loading = styleLayer(STYLE_RHEA, readStyleRhea);
}
