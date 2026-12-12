// The signup-05 block: upstream's form, every field named by its label, and agent-ready.
// Not covered: the painted layout, which the parity capture of /view/signup-05 judges.
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Signup05 } from './index';

const bridge = probeBridge();

describe('Signup05', () => {
  it('draws the heading, a field for each label and the buttons, in upstream\'s order', async () => {
    await render(Signup05);
    expect(screen.getByText('Welcome to Acme Inc.')).toBeTruthy();
    for (const label of ['Email']) expect(screen.getByLabelText(label).tagName).toBe('INPUT');
    expect(screen.getAllByRole('button').map((button) => button.textContent!.trim())).toEqual(['Create Account', 'Continue with Apple', 'Continue with Google']);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Signup05);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'signup-05')).failures).toEqual([]);
  });
});
