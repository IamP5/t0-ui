// The signup-04 block: upstream's form, every field named by its label, and agent-ready.
// Not covered: the painted layout, which the parity capture of /view/signup-04 judges.
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Signup04 } from './index';

const bridge = probeBridge();

describe('Signup04', () => {
  it('draws the heading, a field for each label and the buttons, in upstream\'s order', async () => {
    await render(Signup04);
    expect(screen.getByText('Create your account')).toBeTruthy();
    for (const label of ['Email', 'New Password', 'Confirm Password']) expect(screen.getByLabelText(label).tagName).toBe('INPUT');
    expect(screen.getAllByRole('button').map((button) => button.textContent!.trim())).toEqual(['Create Account', 'Sign up with Apple', 'Sign up with Google', 'Sign up with Meta']);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Signup04);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'signup-04')).failures).toEqual([]);
  });
});
