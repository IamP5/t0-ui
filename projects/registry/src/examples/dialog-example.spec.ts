import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { agentEntries, checkAgentReady, probeBridge } from '../../testing/agent';
import { DialogExample } from './dialog-example';
import { TooltipExample } from './tooltip-example';

const bridge = probeBridge();
const out: unknown[] = [];
const log = (...a: unknown[]) => out.push(a);
afterAll(async () => { const fs = await import(/* @vite-ignore */ ['node', 'fs'].join(':')); fs.writeFileSync('/private/tmp/claude-501/s/755391321876/scratchpad/u24-probe.json', JSON.stringify(out, null, 1)); });

describe('probe', () => {
  it('dialog snapshot', async () => {
    const user = userEvent.setup();
    const view = await render(DialogExample);
    log(JSON.stringify(agentEntries(bridge.agent), null, 1));
    log((await checkAgentReady(bridge, view.fixture, 'closed')).failures);
    for (const name of ['Scrollable Content', 'Sticky Footer', 'No Close Button']) {
      await user.click(screen.getByRole('button', { name }));
      await settle();
      log(name, document.activeElement?.outerHTML.slice(0, 200));
      log(JSON.stringify(agentEntries(bridge.agent), null, 1));
      log((await checkAgentReady(bridge, view.fixture, name)).failures);
      if (name !== 'Scrollable Content') { const r = await bridge.agent.act({ steps: [{ ref: name, action: 'press', args: ['Close'] }] }); log('press close', r, screen.queryAllByRole('dialog').length); await settle(); await user.click(screen.getByRole('button', { name })); await settle(); }
      await user.keyboard('{Escape}');
      await settle();
      log('after escape', document.activeElement?.outerHTML.slice(0, 100));
    }
  });
  it('tooltip snapshot', async () => {
    const user = userEvent.setup();
    const view = await render(TooltipExample);
    log(JSON.stringify(agentEntries(bridge.agent), null, 1));
    log(await checkAgentReady(bridge, view.fixture, 'closed'));
    await user.tab();
    await settle();
    log(document.querySelector('span[t0TooltipTrigger]')?.outerHTML);
    log(screen.queryAllByRole('tooltip').map((t) => t.outerHTML.slice(0, 300)));
    log(JSON.stringify(agentEntries(bridge.agent), null, 1));
    log(await checkAgentReady(bridge, view.fixture, 'open'));
  });
});
