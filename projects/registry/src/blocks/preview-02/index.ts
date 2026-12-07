import { Component } from '@angular/core';
import { AccountAccess } from './cards/account-access';
import { CardOverview } from './cards/card-overview';
import { ClaimableBalance } from './cards/claimable-balance';
import { ContributionHistory } from './cards/contribution-history';
import { CoverArt } from './cards/cover-art';
import { DividendIncome } from './cards/dividend-income';
import { EmptyConnectBank } from './cards/empty-connect-bank';
import { EmptyDistributeTrack } from './cards/empty-distribute-track';
import { EmptyExploreCatalog } from './cards/empty-explore-catalog';
import { Faq } from './cards/faq';
import { FrontDoor } from './cards/front-door';
import { IndexInvesting } from './cards/index-investing';
import { KitchenIsland } from './cards/kitchen-island';
import { LoadingCard } from './cards/loading-card';
import { NewMilestone } from './cards/new-milestone';
import { NotificationSettings } from './cards/notification-settings';
import { Payments } from './cards/payments';
import { PayoutThreshold } from './cards/payout-threshold';
import { PowerUsage } from './cards/power-usage';
import { Preferences } from './cards/preferences';
import { QrConnect } from './cards/qr-connect';
import { ReceivingMethod } from './cards/receiving-method';
import { RecentTransactions } from './cards/recent-transactions';
import { ReleaseCatalog } from './cards/release-catalog';
import { RollerShades } from './cards/roller-shades';
import { SavingsProgress } from './cards/savings-progress';
import { SavingsTargets } from './cards/savings-targets';
import { SidebarNav } from './cards/sidebar-nav';
import { SocialLinks } from './cards/social-links';
import { StockPerformance } from './cards/stock-performance';
import { SyncingState } from './cards/syncing-state';
import { TransferFunds } from './cards/transfer-funds';
import { UpcomingPayments } from './cards/upcoming-payments';

@Component({
  selector: 't0-preview-02',
  imports: [
    AccountAccess,
    CardOverview,
    ClaimableBalance,
    ContributionHistory,
    CoverArt,
    DividendIncome,
    EmptyConnectBank,
    EmptyDistributeTrack,
    EmptyExploreCatalog,
    Faq,
    FrontDoor,
    IndexInvesting,
    KitchenIsland,
    LoadingCard,
    NewMilestone,
    NotificationSettings,
    Payments,
    PayoutThreshold,
    PowerUsage,
    Preferences,
    QrConnect,
    ReceivingMethod,
    RecentTransactions,
    ReleaseCatalog,
    RollerShades,
    SavingsProgress,
    SavingsTargets,
    SidebarNav,
    SocialLinks,
    StockPerformance,
    SyncingState,
    TransferFunds,
    UpcomingPayments,
  ],
  template: `
    <div
      class="overflow-x-auto overflow-y-hidden bg-muted contain-[paint] [--gap:--spacing(4)] min-[100rem]:[--gap:--spacing(12)] md:[--gap:--spacing(10)] dark:bg-background"
    >
      <div class="flex w-full min-w-max justify-center">
        <div
          class="grid w-[2400px] grid-cols-7 items-start gap-(--gap) bg-muted p-(--gap) md:w-[3000px] dark:bg-background *:[div]:gap-(--gap)"
          data-slot="capture-target"
        >
          <div class="flex flex-col p-1 [contain-intrinsic-size:380px_1200px] [content-visibility:auto]">
            <t0-contribution-history />
            <t0-empty-distribute-track />
            <t0-qr-connect />
            <t0-dividend-income />
            <t0-index-investing />
            <t0-syncing-state />
          </div>
          <div class="flex flex-col p-1 [contain-intrinsic-size:380px_1200px] [content-visibility:auto]">
            <t0-payout-threshold />
            <t0-claimable-balance />
            <t0-preferences />
            <t0-savings-progress />
            <t0-kitchen-island />
          </div>
          <div class="col-span-2 flex flex-col p-1 [contain-intrinsic-size:760px_1200px] [content-visibility:auto]">
            <t0-savings-targets />
            <t0-recent-transactions />
            <div class="grid grid-cols-2 items-start gap-(--gap)">
              <div class="flex flex-col gap-(--gap)">
                <t0-sidebar-nav />
                <t0-faq />
              </div>
              <div class="flex flex-col gap-(--gap)">
                <t0-payments />
                <t0-front-door />
              </div>
            </div>
            <t0-release-catalog />
          </div>
          <div class="flex flex-col p-1 [contain-intrinsic-size:380px_1200px] [content-visibility:auto]">
            <t0-account-access />
            <t0-card-overview />
            <t0-transfer-funds />
            <t0-cover-art />
            <t0-loading-card />
          </div>
          <div class="flex flex-col p-1 [contain-intrinsic-size:380px_1200px] [content-visibility:auto]">
            <t0-receiving-method />
            <t0-power-usage />
            <t0-empty-connect-bank />
            <t0-upcoming-payments />
            <t0-roller-shades />
          </div>
          <div class="flex flex-col p-1 [contain-intrinsic-size:380px_1200px] [content-visibility:auto]">
            <t0-stock-performance />
            <t0-empty-explore-catalog />
            <t0-new-milestone />
            <t0-social-links />
            <t0-notification-settings />
          </div>
        </div>
      </div>
    </div>
  `,
})
export class Preview02 {}
