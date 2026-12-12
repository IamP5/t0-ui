// The login-01 block: upstream's form, every field named by its label, and agent-ready.
// Not covered: the painted layout, which the parity capture of /view/login-01 judges.
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Login01 } from './index';

const bridge = probeBridge();

describe('Login01', () => {
  it('draws the heading, a field for each label and the buttons, in upstream\'s order', async () => {
    await render(Login01);
    expect(screen.getByText('Login to your account')).toBeTruthy();
    for (const label of ['Email', 'Password']) expect(screen.getByLabelText(label).tagName).toBe('INPUT');
    expect(screen.getAllByRole('button').map((button) => button.textContent!.trim())).toEqual(['Login', 'Login with Google']);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Login01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'login-01')).failures).toEqual([]);
  });
});
