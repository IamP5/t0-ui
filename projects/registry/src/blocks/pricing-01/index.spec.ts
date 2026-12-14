// The pricing-01 block: each plan with its price, the switch between monthly and yearly, and what a
// screen reader hears after it. Not covered: the digits that roll, which the spec of animated-counter
// and `verification/motion/marketing-blocks.test.ts` check.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { PLANS } from './data';
import { Pricing01 } from './index';

const bridge = probeBridge();

const cards = (host: Element) => [...host.querySelectorAll('[data-slot=card]')];
const prices = (host: Element) => cards(host).map((card) => card.querySelector('[data-slot=animated-counter] > .sr-only')!.textContent);

describe('Pricing01', () => {
  it('draws each plan with its heading, its features and a link with a name of its own', async () => {
    await render(Pricing01);
    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(PLANS.map(({ name }) => name));
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(PLANS.flatMap(({ features }) => features));
    const links = screen.getAllByRole('link').map((link) => link.textContent!.trim());
    expect(links).toEqual(PLANS.map(({ action }) => action));
    expect(new Set(links).size).toBe(PLANS.length);
  });

  it('marks the one plan most customers take, in words too', async () => {
    const { container } = await render(Pricing01);
    expect(PLANS.filter(({ featured }) => featured)).toHaveLength(1);
    expect(cards(container).filter((card) => card.classList.contains('ring-primary')).map((card) => card.textContent!.includes('Most popular'))).toEqual([true]);
  });

  it('shows the prices of a month, then those of a year, and says them in one sentence', async () => {
    const { container, fixture } = await render(Pricing01);
    const said = () => container.querySelector('[aria-live=polite]')!.textContent;
    expect(prices(container)).toEqual(['$0', '$30', '$80']);
    expect(said()).toBe('Prices per user a month, billed monthly: Starter $0, Team $30, Business $80.');

    await userEvent.click(screen.getByRole('radio', { name: 'Yearly' }));
    await fixture.whenStable();
    expect(prices(container)).toEqual(['$0', '$24', '$64']);
    expect(said()).toBe('Prices per user a month, billed yearly: Starter $0, Team $24, Business $64.');
    expect(screen.getByText('$288 billed once a year')).toBeTruthy();
  });

  it('writes a price with cents the same way on the card, in the sentence and for the year', async () => {
    const team = PLANS[1]! as { monthly: number; yearly: number };
    const { monthly, yearly } = team;
    try {
      Object.assign(team, { monthly: 12.5, yearly: 8.3 });
      const { container, fixture } = await render(Pricing01);
      const said = () => container.querySelector('[aria-live=polite]')!.textContent;
      expect(prices(container)).toEqual(['$0', '$12.50', '$80']);
      expect(said()).toContain('Team $12.50, Business $80.');
      await userEvent.click(screen.getByRole('radio', { name: 'Yearly' }));
      await fixture.whenStable();
      expect(prices(container)).toEqual(['$0', '$8.30', '$64']);
      expect(said()).toContain('Team $8.30, Business $64.');
      expect(screen.getByText('$99.60 billed once a year')).toBeTruthy();
    } finally {
      Object.assign(team, { monthly, yearly });
    }
  });

  it('changes the prices with the arrow keys', async () => {
    const { container, fixture } = await render(Pricing01);
    screen.getByRole('radio', { name: 'Monthly' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await fixture.whenStable();
    expect(prices(container)).toEqual(['$0', '$24', '$64']);
  });

  it('keeps the saving its text promises', () => {
    for (const { monthly, yearly } of PLANS) expect(yearly).toBeCloseTo(monthly * 0.8);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Pricing01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'pricing-01')).failures).toEqual([]);
  });
});
