// The login-04 block: upstream's form, every field named by its label, and agent-ready.
// Not covered: the painted layout, which the parity capture of /view/login-04 judges.
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Login04 } from './index';

const bridge = probeBridge();

describe('Login04', () => {
  it('draws the heading, a field for each label and the buttons, in upstream\'s order', async () => {
    await render(Login04);
    expect(screen.getByText('Welcome back')).toBeTruthy();
    for (const label of ['Email', 'Password']) expect(screen.getByLabelText(label).tagName).toBe('INPUT');
    expect(screen.getAllByRole('button').map((button) => button.textContent!.trim())).toEqual(['Login', 'Login with Apple', 'Login with Google', 'Login with Meta']);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Login04);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'login-04')).failures).toEqual([]);
  });
});
