import { signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Bubble, BubbleContent } from '../bubble/bubble';
import { Button } from '../button/button';
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from './message';

const imports = [MessageGroup, Message, MessageAvatar, MessageContent, MessageHeader, MessageFooter];
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Message', () => {
  // A div's `align` attribute is an HTML presentational hint for `text-align`. shadcn's React part
  // takes `align` out of the props, so it never reaches the element and its text starts at the start.
  // jsdom computes no presentational hints, so the spec reads the attribute.
  it('keeps align="end" off the element, so it does not set text-align: end on the text', async () => {
    await render(`<div t0Message align="end" data-testid="message"><p>A reply long enough to wrap.</p></div>`, {
      imports,
    });
    const message = screen.getByTestId('message');
    expect(message).toHaveAttribute('data-align', 'end');
    expect(message).not.toHaveAttribute('align');
  });

  it('gives every part its data-slot and starts a message at the start', async () => {
    await render(
      `<div t0MessageGroup data-testid="group">
         <div t0Message data-testid="message">
           <div t0MessageAvatar role="img" aria-label="Rabbit">R</div>
           <div t0MessageContent data-testid="content">
             <div t0MessageHeader>Oliver</div>
             <p>It is 4:55 PM.</p>
             <div t0MessageFooter>Delivered</div>
           </div>
         </div>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('group')).toHaveAttribute('data-slot', 'message-group');
    const message = screen.getByTestId('message');
    expect(message).toHaveAttribute('data-slot', 'message');
    expect(message).toHaveAttribute('data-align', 'start');
    expect(screen.getByRole('img', { name: 'Rabbit' })).toHaveAttribute('data-slot', 'message-avatar');
    expect(screen.getByTestId('content')).toHaveAttribute('data-slot', 'message-content');
    expect(screen.getByText('Oliver')).toHaveAttribute('data-slot', 'message-header');
    expect(screen.getByText('Delivered')).toHaveAttribute('data-slot', 'message-footer');
  });

  it('writes the side a message is given, which its parts and a Bubble inside style themselves from', async () => {
    await render(
      `<div t0Message align="end" data-testid="message">
         <div t0MessageContent data-testid="content">
           <div t0Bubble data-testid="bubble"><div t0BubbleContent>Deploying to prod.</div></div>
           <div t0MessageFooter>Delivered</div>
         </div>
       </div>`,
      { imports: [...imports, Bubble, BubbleContent] },
    );
    const message = screen.getByTestId('message');
    expect(message).toHaveAttribute('data-align', 'end');
    expect(message).toHaveClass('group/message', 'data-[align=end]:flex-row-reverse');
    expect(screen.getByTestId('content')).toHaveClass('group-data-[align=end]/message:*:data-slot:self-end');
    expect(screen.getByTestId('bubble')).toHaveClass('group-data-[align=end]/message:self-end');
    expect(screen.getByText('Delivered')).toHaveClass('group-data-[align=end]/message:justify-end');
  });

  it('keeps the element each part is written on', async () => {
    await render(
      `<li t0Message data-testid="message"><span t0MessageAvatar data-testid="avatar">R</span></li>`,
      { imports },
    );
    expect(screen.getByTestId('message').tagName).toBe('LI');
    expect(screen.getByTestId('avatar').tagName).toBe('SPAN');
  });

  it('adds no entry of its own for an agent and leaves a control in its footer usable by name', async () => {
    const delivery = signal('Not delivered');
    await render(
      `<div t0Message align="end">
         <div t0MessageAvatar role="img" aria-label="Me">ME</div>
         <div t0MessageContent>
           <p>It is a one-line change.</p>
           <div t0MessageFooter data-testid="footer">
             {{ delivery() }}
             <button t0Button variant="link" size="xs" (action)="delivery.set('Sending again for the ' + $event.source)">Retry sending</button>
           </div>
         </div>
       </div>`,
      { imports: [...imports, Button], componentProperties: { delivery } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    expect(entries.map((entry) => [entry.component, entry.label])).toEqual([['button', 'Retry sending']]);

    const footer = screen.getByTestId('footer');
    expect(footer).toHaveTextContent(/^Not delivered Retry sending$/);
    const result = await agent.act({ steps: [{ ref: 'Retry sending', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    await waitFor(() => expect(footer).toHaveTextContent(/^Sending again for the agent Retry sending$/));
  });

  it('lets a user class win on every part', async () => {
    await render(
      `<div t0MessageGroup class="gap-6" data-testid="group">
         <div t0Message class="gap-4 text-base" data-testid="message">
           <div t0MessageAvatar class="min-w-10 bg-card" data-testid="avatar">R</div>
           <div t0MessageContent class="gap-1" data-testid="content">
             <div t0MessageHeader class="px-1 text-foreground">Oliver</div>
             <div t0MessageFooter class="px-1 text-foreground">Delivered</div>
           </div>
         </div>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('group')).toHaveClass('gap-6');
    expect(screen.getByTestId('group')).not.toHaveClass('gap-2');
    expect(screen.getByTestId('message')).toHaveClass('gap-4', 'text-base');
    expect(screen.getByTestId('message')).not.toHaveClass('gap-2');
    expect(screen.getByTestId('message')).not.toHaveClass('text-sm');
    expect(screen.getByTestId('avatar')).toHaveClass('min-w-10', 'bg-card');
    expect(screen.getByTestId('avatar')).not.toHaveClass('min-w-8');
    expect(screen.getByTestId('avatar')).not.toHaveClass('bg-muted');
    expect(screen.getByTestId('content')).toHaveClass('gap-1');
    expect(screen.getByTestId('content')).not.toHaveClass('gap-2.5');
    for (const text of ['Oliver', 'Delivered']) {
      expect(screen.getByText(text)).toHaveClass('px-1', 'text-foreground');
      expect(screen.getByText(text)).not.toHaveClass('px-3');
      expect(screen.getByText(text)).not.toHaveClass('text-muted-foreground');
    }
  });
});
