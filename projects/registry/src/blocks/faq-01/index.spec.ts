// The faq-01 block: a heading for each question, the first answer open, and the closed ones in the
// page for the find bar of the browser.
import { render, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Faq01 } from './index';

const bridge = probeBridge();

describe('Faq01', () => {
  it('starts with the first answer open and keeps it open beside another', async () => {
    const { container } = await render(Faq01);
    const view = within(container as HTMLElement);
    const questions = view.getAllByRole('heading', { level: 3 }).map((heading) => within(heading).getByRole('button'));
    const open = () => questions.map((question) => question.getAttribute('aria-expanded') === 'true');
    expect(open()).toEqual([true, false, false, false, false, false]);
    await userEvent.setup().click(questions[1]!);
    expect(open()).toEqual([true, true, false, false, false, false]);
  });

  it('keeps a closed answer in the page, for the find bar', async () => {
    const { container } = await render(Faq01);
    const panel = within(container as HTMLElement).getByText(/You can export everything/).closest('[data-slot="accordion-panel"]')!;
    expect(panel.getAttribute('hidden')).toBe('until-found');
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Faq01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'faq-01')).failures).toEqual([]);
  });
});
