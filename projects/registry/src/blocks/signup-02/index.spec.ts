// The signup-02 block: upstream's form, every field named by its label, and agent-ready.
// Not covered: the painted layout, which the parity capture of /view/signup-02 judges.
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Signup02 } from './index';

const bridge = probeBridge();

describe('Signup02', () => {
  it('draws the heading, a field for each label and the buttons, in upstream\'s order', async () => {
    await render(Signup02);
    expect(screen.getByText('Create your account')).toBeTruthy();
    for (const label of ['Full Name', 'Email', 'New Password', 'Confirm Password']) expect(screen.getByLabelText(label).tagName).toBe('INPUT');
    expect(screen.getAllByRole('button').map((button) => button.textContent!.trim())).toEqual(['Create Account', 'Sign up with GitHub']);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Signup02);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'signup-02')).failures).toEqual([]);
  });
});
