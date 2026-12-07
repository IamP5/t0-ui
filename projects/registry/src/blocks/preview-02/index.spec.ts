// jsdom applies no stylesheet and has no layout. `stubChartLayout` gives every element a 400 by 250
// box so the Unovis cards draw. Not covered: that the grid draws seven tracks and the third column
// spans two, the widths, the gap, content-visibility, horizontal scroll, overlap between cards, and
// painted styles. Each card's own behavior is its own spec's.
import { type Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { stubChartLayout } from '../../../testing/chart-layout';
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
import { Preview02 } from './index';

const bridge = probeBridge();

stubChartLayout();

const TIMEOUT_MS = 60_000;

const NESTED = 'nested grid';

const COLUMNS = [
  ['contribution-history', 'empty-distribute-track', 'qr-connect', 'dividend-income', 'index-investing', 'syncing-state'],
  ['payout-threshold', 'claimable-balance', 'preferences', 'savings-progress', 'kitchen-island'],
  ['savings-targets', 'recent-transactions', NESTED, 'release-catalog'],
  ['account-access', 'card-overview', 'transfer-funds', 'cover-art', 'loading-card'],
  ['receiving-method', 'power-usage', 'empty-connect-bank', 'upcoming-payments', 'roller-shades'],
  ['stock-performance', 'empty-explore-catalog', 'new-milestone', 'social-links', 'notification-settings'],
];

const NESTED_COLUMNS = [
  ['sidebar-nav', 'faq'],
  ['payments', 'front-door'],
];

const CARDS: Record<string, Type<unknown>> = {
  'account-access': AccountAccess,
  'card-overview': CardOverview,
  'claimable-balance': ClaimableBalance,
  'contribution-history': ContributionHistory,
  'cover-art': CoverArt,
  'dividend-income': DividendIncome,
  'empty-connect-bank': EmptyConnectBank,
  'empty-distribute-track': EmptyDistributeTrack,
  'empty-explore-catalog': EmptyExploreCatalog,
  faq: Faq,
  'front-door': FrontDoor,
  'index-investing': IndexInvesting,
  'kitchen-island': KitchenIsland,
  'loading-card': LoadingCard,
  'new-milestone': NewMilestone,
  'notification-settings': NotificationSettings,
  payments: Payments,
  'payout-threshold': PayoutThreshold,
  'power-usage': PowerUsage,
  preferences: Preferences,
  'qr-connect': QrConnect,
  'receiving-method': ReceivingMethod,
  'recent-transactions': RecentTransactions,
  'release-catalog': ReleaseCatalog,
  'roller-shades': RollerShades,
  'savings-progress': SavingsProgress,
  'savings-targets': SavingsTargets,
  'sidebar-nav': SidebarNav,
  'social-links': SocialLinks,
  'stock-performance': StockPerformance,
  'syncing-state': SyncingState,
  'transfer-funds': TransferFunds,
  'upcoming-payments': UpcomingPayments,
};

const CARD_SELECTORS = Object.keys(CARDS)
  .map((name) => `t0-${name}`)
  .join(', ');

// Each card is agent-ready on its own. Side by side, these names repeat across cards, so a step
// that sends one reaches more than one control. Renaming is the cards' work, not the index's.
const COLLISIONS = [
  '"Close" names 5 components when a step sends press: button "Close", button "Close", button "Close", button "Close", button "Close".',
  '"Cancel" names 2 components when a step sends press: button "Cancel", button "Cancel".',
  '"Save Preferences" names 2 components when a step sends press: button "Save Preferences", button "Save Preferences".',
  '"Transactions" names 2 components when a step sends press: button "Recurring card payments Manage your repeated card transactions.", button "Transactions".',
  '"Goals" names 2 components when a step sends press: accordion "Goals questions", button "Goals", tabs "Question topic".',
  '"Billing" names 2 components when a step sends press: accordion "Billing questions", button "Billing", tabs "Question topic".',
  '"Notifications" names 2 components when a step sends press: button "Notifications", switch "Email Notifications".',
  '"Security" names 3 components when a step sends press: button "Security", button "Update Security", checkbox "Security alerts".',
].map((failure) => `preview-02: ${failure}`);

let fixture: ComponentFixture<unknown>;

async function render(component: Type<unknown>) {
  TestBed.resetTestingModule();
  fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

afterEach(() => fixture.destroy());

const names = (parent: Element) =>
  [...parent.children].map((child) => (child.tagName === 'DIV' ? NESTED : child.tagName.toLowerCase().replace(/^t0-/, '')));

describe('Preview02', () => {
  it('lays out six columns, the third spanning two, with the cards in the order of shadcn', async () => {
    const block = await render(Preview02);
    const grid = block.querySelector('[data-slot="capture-target"]')!;
    expect(grid).toHaveClass('grid', 'grid-cols-7');
    expect([...grid.children].map((column) => column.classList.contains('col-span-2'))).toEqual([false, false, true, false, false, false]);
    expect([...grid.children].map(names)).toEqual(COLUMNS);

    const nested = grid.children[2].children[2];
    expect(nested).toHaveClass('grid', 'grid-cols-2');
    expect([...nested.children].map(names)).toEqual(NESTED_COLUMNS);
  });

  it('renders each of the 33 cards, and each of the 9 charts in 6 of them draws', async () => {
    const block = await render(Preview02);
    const hosts = [...block.querySelectorAll(CARD_SELECTORS)];
    expect(hosts.map((host) => host.tagName.toLowerCase().replace(/^t0-/, '')).sort()).toEqual(Object.keys(CARDS).sort());
    for (const host of hosts) {
      expect(host.querySelector('[data-slot="card"], [data-slot="file-input"]'), host.tagName).not.toBeNull();
      expect(host.textContent!.trim() || host.querySelectorAll('[data-slot="skeleton"]').length, host.tagName).toBeTruthy();
    }
    const plots = [...block.querySelectorAll('[data-slot="chart-plot"]')];
    expect(plots.map((plot) => plot.closest(CARD_SELECTORS)!.tagName.toLowerCase())).toEqual([
      't0-contribution-history',
      ...Array(4).fill('t0-dividend-income'),
      't0-savings-progress',
      't0-card-overview',
      't0-power-usage',
      't0-stock-performance',
    ]);
    for (const plot of plots) expect(plot.querySelector('svg path, svg rect'), plot.getAttribute('aria-label') ?? '').not.toBeNull();
  });

  it('K5: fails on the whole block only where a name repeats across cards', { timeout: TIMEOUT_MS }, async () => {
    await render(Preview02);
    const ready = await checkAgentReady(bridge, fixture, 'preview-02');
    expect(ready.failures).toEqual(COLLISIONS);
    expect([ready.entries, ready.probes]).toEqual([119, 176]);
  });

  it.for(Object.keys(CARDS))('K5: %s is agent-ready on its own', { timeout: TIMEOUT_MS }, async (name) => {
    await render(CARDS[name]);
    expect((await checkAgentReady(bridge, fixture, name)).failures).toEqual([]);
  });
});
