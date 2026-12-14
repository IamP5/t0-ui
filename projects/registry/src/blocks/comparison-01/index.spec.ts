// The comparison-01 block: what a mark says to a screen reader, the switch that keeps the rows that
// differ, and the column a phone shows beside the product. `verification/motion/comparison-01.test.ts`
// holds the sticky header and the motion of the rows, which need a browser.
import { render, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Comparison01 } from './index';

const bridge = probeBridge();

async function open() {
  const { container, fixture } = await render(Comparison01);
  const view = within(container as HTMLElement);
  const features = () => view.getAllByRole('rowheader').filter((head) => head.getAttribute('scope') === 'row');
  return { container, fixture, view, features, user: userEvent.setup() };
}

describe('Comparison01', () => {
  it('names each column and says what each mark means', async () => {
    const { view } = await open();
    const table = within(view.getByRole('table', { name: 'How Acme compares' }));
    expect(table.getAllByRole('columnheader').map((head) => head.textContent!.trim().split(/\s{2,}/)[0])).toEqual([
      'Feature',
      'Acme',
      'Legacy suite',
      'Point tools',
      'In-house',
    ]);
    const offline = table.getByRole('rowheader', { name: 'Offline mode' }).closest('tr')!;
    expect([...offline.querySelectorAll('td')].map((cell) => cell.textContent!.trim())).toEqual(['Included', 'Desktop only', 'Not included', 'Not included']);
  });

  it('keeps the rows that differ, and brings the others back in their places', async () => {
    const { view, features, user } = await open();
    const all = features().map((head) => head.textContent!.trim());
    expect(all).toHaveLength(12);
    const toggle = view.getByRole('switch', { name: 'Only show differences' });
    await user.click(toggle);
    await waitFor(() => expect(features()).toHaveLength(9));
    expect(view.queryByRole('rowheader', { name: 'Daily backups' })).toBeNull();
    expect(view.getByText('9 of 12 features shown')).toBeTruthy();
    await user.click(toggle);
    await waitFor(() => expect(features().map((head) => head.textContent!.trim())).toEqual(all));
  });

  it('gives a phone the product and the column picked beside it', async () => {
    const { container, view, user } = await open();
    const onPhone = () =>
      [...container.querySelectorAll('thead th[scope="col"]:not(.max-md\\:hidden)')].map((head) => head.textContent!.trim().split(/\s{2,}/)[0]);
    expect(onPhone()).toEqual(['Acme', 'Legacy suite']);
    await user.selectOptions(view.getByLabelText('Compare with'), 'In-house');
    expect(onPhone()).toEqual(['Acme', 'In-house']);
  });

  it('is agent-ready', async () => {
    const { fixture } = await open();
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'comparison-01')).failures).toEqual([]);
  });
});
