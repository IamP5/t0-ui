import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from './accordion';

const imports = [Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger];

const faq = (rootAttrs = '') => `
  <div t0Accordion aria-label="FAQ" ${rootAttrs}>
    <div t0AccordionItem value="shipping">
      <h3 t0AccordionHeader><button t0AccordionTrigger>Shipping</button></h3>
      <div t0AccordionPanel>Orders arrive in five days.</div>
    </div>
    <div t0AccordionItem value="returns">
      <h3 t0AccordionHeader><button t0AccordionTrigger>Returns</button></h3>
      <div t0AccordionPanel>Return within 30 days.</div>
    </div>
    <div t0AccordionItem value="support" disabled>
      <h3 t0AccordionHeader><button t0AccordionTrigger>Support</button></h3>
      <div t0AccordionPanel>Write to us.</div>
    </div>
  </div>`;

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Accordion', () => {
  it('renders headings whose triggers report their state', async () => {
    await render(faq(), { imports });
    expect(screen.getByRole('heading', { level: 3, name: 'Shipping' })).toBeInTheDocument();
    const shipping = screen.getByRole('button', { name: 'Shipping' });
    expect(shipping).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Support' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByText('Orders arrive in five days.')).not.toBeVisible();
  });

  it('opens one item at a time with click, Enter and Space', async () => {
    const user = userEvent.setup();
    await render(faq(), { imports });
    const shipping = screen.getByRole('button', { name: 'Shipping' });
    const returns = screen.getByRole('button', { name: 'Returns' });

    await user.click(shipping);
    expect(shipping).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region', { name: 'Shipping' })).toHaveTextContent('Orders arrive');

    returns.focus();
    await user.keyboard('{Enter}');
    expect(returns).toHaveAttribute('aria-expanded', 'true');
    expect(shipping).toHaveAttribute('aria-expanded', 'false');

    await user.keyboard(' ');
    expect(returns).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens several items with multiple and reports the value', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(faq('multiple (valueChange)="change($event)"'), {
      imports,
      componentProperties: { change },
    });
    await user.click(screen.getByRole('button', { name: 'Shipping' }));
    await user.click(screen.getByRole('button', { name: 'Returns' }));
    expect(change).toHaveBeenLastCalledWith(['shipping', 'returns']);
    expect(screen.getByRole('button', { name: 'Shipping' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('lets a user class win on the trigger and on the item', async () => {
    await render(
      `<div t0Accordion [defaultValue]="['a']">
        <div t0AccordionItem value="a" class="border-b-2">
          <h3 t0AccordionHeader><button t0AccordionTrigger class="py-4">A</button></h3>
          <div t0AccordionPanel>Panel A</div>
        </div>
      </div>`,
      { imports },
    );
    const trigger = screen.getByRole('button', { name: 'A' });
    expect(trigger).toHaveClass('py-4');
    expect(trigger).not.toHaveClass('py-2.5');
    expect(trigger).toHaveAttribute('data-open');
    const panel = screen.getByRole('region', { name: 'A' });
    expect(panel.closest('[data-slot="accordion-item"]')).toHaveClass('border-b-2');
  });

  it('puts the content and a bound user class on the element inside the panel, so the panel can collapse to nothing', async () => {
    await render(
      `<div t0Accordion [defaultValue]="['a']">
        <div t0AccordionItem value="a">
          <h3 t0AccordionHeader><button t0AccordionTrigger>A</button></h3>
          <div t0AccordionPanel [class]="'pb-6 text-base'">Panel A</div>
        </div>
      </div>`,
      { imports },
    );
    const panel = screen.getByRole('region', { name: 'A' });
    expect(panel).toHaveClass('motion-collapse', 'overflow-hidden', 'text-sm');
    expect(panel).not.toHaveClass('pb-6', 'text-base');
    const inner = screen.getByText('Panel A');
    expect(inner.parentElement).toBe(panel);
    expect(inner).toHaveClass('pt-0', 'pb-6', 'text-base');
    expect(inner).not.toHaveClass('pb-2.5');
  });

  it('lets an agent find the accordion and open, close and toggle its items by name', async () => {
    await render(faq(), { imports });
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    const accordion = entries.find((entry) => entry.label === 'FAQ');
    expect(accordion, 'FAQ is missing from the snapshot').toMatchObject({
      component: 'accordion',
      items: [
        { value: 'shipping', label: 'Shipping' },
        { value: 'returns', label: 'Returns' },
        { value: 'support', label: 'Support' },
      ],
    });
    const expanded = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-expanded');
    const act = (action: string, item: string) => agent.act({ steps: [{ ref: 'FAQ', action, args: [item] }] });

    const opened = await act('open', 'Returns');
    expect(opened.ok, opened.error?.message).toBe(true);
    expect(expanded('Returns')).toBe('true');

    const closed = await act('close', 'Returns');
    expect(closed.ok, closed.error?.message).toBe(true);
    expect(expanded('Returns')).toBe('false');

    const toggled = await act('toggle', 'Shipping');
    expect(toggled.ok, toggled.error?.message).toBe(true);
    expect(expanded('Shipping')).toBe('true');

    const refused = await act('open', 'Support');
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain('disabled');
    expect(expanded('Support')).toBe('false');
    expect(expanded('Shipping')).toBe('true');
  });

  it('lets an agent open and close every item of a multiple accordion', async () => {
    await render(faq('multiple'), { imports });
    const expanded = () =>
      screen.getAllByRole('button').map((trigger) => trigger.getAttribute('aria-expanded'));

    const all = await agent.act({ steps: [{ ref: 'FAQ', action: 'openAll' }] });
    expect(all.ok, all.error?.message).toBe(true);
    expect(expanded()).toEqual(['true', 'true', 'false']);

    const none = await agent.act({ steps: [{ ref: 'FAQ', action: 'closeAll' }] });
    expect(none.ok, none.error?.message).toBe(true);
    expect(expanded()).toEqual(['false', 'false', 'false']);
  });
});
