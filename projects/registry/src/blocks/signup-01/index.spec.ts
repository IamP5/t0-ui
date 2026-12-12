// The signup-01 block: upstream's form, every field named by its label, and agent-ready.
// Not covered: the painted layout, which the parity capture of /view/signup-01 judges.
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Signup01 } from './index';

const bridge = probeBridge();

describe('Signup01', () => {
  it('draws the heading, a field for each label and the buttons, in upstream\'s order', async () => {
    await render(Signup01);
    expect(screen.getByText('Create an account')).toBeTruthy();
    for (const label of ['Full Name', 'Email', 'New Password', 'Confirm Password']) expect(screen.getByLabelText(label).tagName).toBe('INPUT');
    expect(screen.getAllByRole('button').map((button) => button.textContent!.trim())).toEqual(['Create Account', 'Sign up with Google']);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Signup01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'signup-01')).failures).toEqual([]);
  });
});
