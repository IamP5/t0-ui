// The login-03 block: upstream's form, every field named by its label, and agent-ready.
// Not covered: the painted layout, which the parity capture of /view/login-03 judges.
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Login03 } from './index';

const bridge = probeBridge();

describe('Login03', () => {
  it('draws the heading, a field for each label and the buttons, in upstream\'s order', async () => {
    await render(Login03);
    expect(screen.getByText('Welcome back')).toBeTruthy();
    for (const label of ['Email', 'Password']) expect(screen.getByLabelText(label).tagName).toBe('INPUT');
    expect(screen.getAllByRole('button').map((button) => button.textContent!.trim())).toEqual(['Login with Apple', 'Login with Google', 'Login']);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Login03);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'login-03')).failures).toEqual([]);
  });
});
