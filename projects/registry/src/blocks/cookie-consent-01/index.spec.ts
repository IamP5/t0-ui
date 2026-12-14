// The cookie-consent-01 block: the card comes once the page runs, every optional cookie starts off, each button gives
// the choice it names, and focus goes back to where it was before the card.
// Not covered: the way the card moves, which jsdom cannot draw.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { CookieConsent01 } from './index';

const bridge = probeBridge();

const open = async () => {
  const { fixture } = await render(CookieConsent01);
  await fixture.whenStable();
  const press = async (name: string) => {
    await userEvent.click(screen.getByRole('button', { name }));
    await fixture.whenStable();
  };
  return { fixture, press };
};
const gone = () => vi.waitFor(() => expect(screen.queryByRole('region', { name: 'Cookies on this site' })).toBeNull());

describe('CookieConsent01', () => {
  it('opens with every optional cookie off, and takes no focus', async () => {
    const { press } = await open();
    expect(document.activeElement).toBe(document.body);
    await press('Choose cookies');
    const switches = within(screen.getByRole('region')).getAllByRole('switch');
    expect(switches.map((control) => control.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false']);
  });

  it('declines as plainly as it accepts', async () => {
    const { press } = await open();
    const [decline, accept] = ['Decline all', 'Accept all'].map((name) => screen.getByRole('button', { name }));
    expect(decline!.className).toBe(accept!.className);
    await press('Decline all');
    expect(screen.getByRole('status').textContent).toBe('Only necessary cookies are on.');
    await gone();
  });

  it('gives focus to the page, or back to the button that opened it, and shows the last choice there', async () => {
    const { press } = await open();
    await press('Choose cookies');
    await userEvent.click(screen.getByRole('switch', { name: 'Analytics' }));
    await press('Save these choices');
    expect(screen.getByRole('status').textContent).toBe('Cookies that are on: necessary, analytics.');
    expect(document.activeElement).toBe(screen.getByRole('main'));
    await gone();

    await press('Cookie settings');
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Cookies on this site' }));
    expect(screen.getByRole('switch', { name: 'Analytics' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('switch', { name: 'Marketing' }).getAttribute('aria-checked')).toBe('false');
    await press('Decline all');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cookie settings' }));
  });

  it('gives focus back to what had it before the visitor answered, and scrolls nothing', async () => {
    await open();
    const field = document.body.appendChild(document.createElement('input'));
    field.focus();
    const focus = vi.spyOn(field, 'focus');
    await userEvent.click(screen.getByRole('button', { name: 'Accept all' }));
    expect(document.activeElement).toBe(field);
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    field.remove();
  });

  it.each([
    ['Accept all', 'true'],
    ['Decline all', 'false'],
  ])('forgets a switch that was not saved, also when the same answer is given again: %s', async (answer, checked) => {
    const { press } = await open();
    await press(answer);
    await gone();
    const analytics = () => screen.getByRole('switch', { name: 'Analytics' });
    for (const _ of [1, 2]) {
      await press('Cookie settings');
      expect(analytics().getAttribute('aria-checked')).toBe(checked);
      await userEvent.click(analytics());
      await press(answer);
      await gone();
    }
  });

  it('stays closed while the key that closed it is still down', async () => {
    await open();
    screen.getByRole('button', { name: 'Decline all' }).focus();
    await userEvent.keyboard('{Enter>6/}');
    expect(document.activeElement).toBe(screen.getByRole('main'));
    await gone();
  });

  it('is agent-ready', async () => {
    const { fixture, press } = await open();
    await press('Choose cookies');
    expect((await checkAgentReady(bridge, fixture, 'cookie-consent-01')).failures).toEqual([]);
  });
});
