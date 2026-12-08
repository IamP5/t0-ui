import { Component, signal } from '@angular/core';
import { render, screen, within } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Button } from '@/components/ui/button/button';
import { Alert, AlertAction, AlertDescription, AlertTitle } from './alert';

const imports = [Alert, AlertTitle, AlertDescription, AlertAction];
// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

@Component({
  imports: [...imports, Button],
  template: `
    <div t0Alert>
      <div t0AlertTitle>Dark mode is here</div>
      <div t0AlertDescription>Dark mode is {{ enabled() ? 'on' : 'off' }}.</div>
      <div t0AlertAction>
        <button t0Button size="xs" (action)="enabled.set(true)">Enable dark mode</button>
      </div>
    </div>
  `,
})
class ActionHost {
  readonly enabled = signal(false);
}

describe('Alert', () => {
  it('gives every part its data-slot and draws the default variant on the card surface', async () => {
    await render(
      `<div t0Alert data-testid="alert">
         <div t0AlertTitle>Payment successful</div>
         <div t0AlertDescription>A receipt is on its way.</div>
         <div t0AlertAction data-testid="action">Undo</div>
       </div>`,
      { imports },
    );
    const alert = screen.getByTestId('alert');
    expect(alert).toHaveAttribute('data-slot', 'alert');
    expect(alert).toHaveClass('bg-card', 'text-card-foreground');
    expect(screen.getByText('Payment successful')).toHaveAttribute('data-slot', 'alert-title');
    expect(screen.getByText('A receipt is on its way.')).toHaveAttribute('data-slot', 'alert-description');
    expect(screen.getByTestId('action')).toHaveAttribute('data-slot', 'alert-action');
  });

  it('draws the destructive variant in the destructive color, description included', async () => {
    await render(
      `<div t0Alert variant="destructive" data-testid="alert">
         <div t0AlertTitle>Payment failed</div>
         <div t0AlertDescription>Check the card number.</div>
       </div>`,
      { imports },
    );
    const alert = screen.getByTestId('alert');
    expect(alert).toHaveClass('text-destructive', '*:data-[slot=alert-description]:text-destructive/90');
    expect(alert).not.toHaveClass('text-card-foreground');
  });

  it('has the alert role, so an alert that appears later is announced', async () => {
    const { container } = await render(`<div t0Alert><div t0AlertTitle>Connection lost</div></div>`, { imports });
    expect(within(container).getByRole('alert')).toHaveTextContent('Connection lost');
  });

  it('lets a user class win on every part', async () => {
    await render(
      `<div t0Alert class="rounded-none" data-testid="alert">
         <div t0AlertTitle class="font-bold">Title</div>
         <div t0AlertDescription class="text-foreground">Description</div>
         <div t0AlertAction class="top-4" data-testid="action">Action</div>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('alert')).toHaveClass('rounded-none');
    expect(screen.getByTestId('alert')).not.toHaveClass('rounded-lg');
    expect(screen.getByText('Title')).toHaveClass('font-bold');
    expect(screen.getByText('Title')).not.toHaveClass('font-medium');
    expect(screen.getByText('Description')).toHaveClass('text-foreground');
    expect(screen.getByText('Description')).not.toHaveClass('text-muted-foreground');
    expect(screen.getByTestId('action')).toHaveClass('top-4');
    expect(screen.getByTestId('action')).not.toHaveClass('top-2');
  });

  it('lets an agent find and press the button in its action', async () => {
    await render(ActionHost);
    const entries = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    expect(entries.map((entry) => `${entry.component}: ${entry.label}`)).toEqual(['button: Enable dark mode']);

    const result = await agent.act({ steps: [{ ref: 'Enable dark mode', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(await screen.findByText('Dark mode is on.')).toHaveAttribute('data-slot', 'alert-description');
  });
});
