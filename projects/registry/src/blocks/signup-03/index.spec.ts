// The signup-03 block: upstream's form, every field named by its label, and agent-ready.
// Not covered: the painted layout, which the parity capture of /view/signup-03 judges.
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Signup03 } from './index';

const bridge = probeBridge();

describe('Signup03', () => {
  it('draws the heading, a field for each label and the buttons, in upstream\'s order', async () => {
    await render(Signup03);
    expect(screen.getByText('Create your account')).toBeTruthy();
    for (const label of ['Full Name', 'Email', 'New Password', 'Confirm Password']) expect(screen.getByLabelText(label).tagName).toBe('INPUT');
    expect(screen.getAllByRole('button').map((button) => button.textContent!.trim())).toEqual(['Create Account']);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Signup03);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'signup-03')).failures).toEqual([]);
  });
});
