import { signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from './bubble';

const imports = [BubbleGroup, Bubble, BubbleContent, BubbleReactions];
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Bubble', () => {
  it('gives every part its data-slot and the default hooks', async () => {
    await render(
      `<div t0BubbleGroup data-testid="group">
         <div t0Bubble data-testid="bubble">
           <div t0BubbleContent>Hello</div>
           <div t0BubbleReactions role="img" aria-label="Reaction: thumbs up">+1</div>
         </div>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('group')).toHaveAttribute('data-slot', 'bubble-group');
    const bubble = screen.getByTestId('bubble');
    expect(bubble).toHaveAttribute('data-slot', 'bubble');
    expect(bubble).toHaveAttribute('data-variant', 'default');
    expect(bubble).toHaveAttribute('data-align', 'start');
    expect(screen.getByText('Hello')).toHaveAttribute('data-slot', 'bubble-content');
    const reactions = screen.getByRole('img', { name: 'Reaction: thumbs up' });
    expect(reactions).toHaveAttribute('data-slot', 'bubble-reactions');
    expect(reactions).toHaveAttribute('data-side', 'bottom');
    expect(reactions).toHaveAttribute('data-align', 'end');
    expect(reactions).toHaveClass('bottom-0', 'right-3');
  });

  it('writes the variant and the side a bubble is given, and the classes that color its content', async () => {
    await render(
      `<div t0Bubble variant="destructive" align="end" data-testid="bubble">
         <div t0BubbleContent>Failed to send</div>
         <div t0BubbleReactions side="top" align="start" data-testid="reactions">!</div>
       </div>`,
      { imports },
    );
    const bubble = screen.getByTestId('bubble');
    expect(bubble).toHaveAttribute('data-variant', 'destructive');
    expect(bubble).toHaveAttribute('data-align', 'end');
    expect(bubble).toHaveClass('group/bubble', '*:data-[slot=bubble-content]:bg-destructive/10');
    expect(bubble).not.toHaveClass('*:data-[slot=bubble-content]:bg-primary');
    expect(screen.getByText('Failed to send')).toHaveClass('group-data-[align=end]/bubble:self-end');
    const reactions = screen.getByTestId('reactions');
    expect(reactions).toHaveAttribute('data-side', 'top');
    expect(reactions).toHaveAttribute('data-align', 'start');
    expect(reactions).toHaveClass('top-0', 'left-3');
    expect(reactions).not.toHaveClass('bottom-0');
    expect(reactions).not.toHaveClass('right-3');
  });

  it('keeps the element the content is written on', async () => {
    await render(
      `<div t0Bubble variant="tinted"><p t0BubbleContent>I forgot my password</p></div>`,
      { imports },
    );
    const content = screen.getByText('I forgot my password');
    expect(content.tagName).toBe('P');
    expect(content).toHaveAttribute('data-slot', 'bubble-content');
  });

  it('lets an agent find a bubble that is a button and press it by its text', async () => {
    const chosen = signal('No reply chosen');
    await render(
      `<div t0Bubble variant="muted"><div t0BubbleContent>How can I help you today?</div></div>
       <div t0Bubble variant="tinted" align="end">
         <button t0BubbleContent uiButton (action)="chosen.set('password, chosen by ' + $event.source)">I forgot my password</button>
       </div>
       <div t0Bubble variant="tinted" align="end">
         <button t0BubbleContent uiButton (action)="chosen.set('human, chosen by ' + $event.source)">Talk to a human</button>
       </div>
       <output aria-label="Reply">{{ chosen() }}</output>`,
      { imports: [...imports, ButtonPrimitive], componentProperties: { chosen } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => entry.label)).toEqual(['I forgot my password', 'Talk to a human']);

    const button = screen.getByRole('button', { name: 'Talk to a human' });
    // ui-sdk's Button takes the data-slot, so the Bubble's `*:data-[slot=bubble-content]:` classes
    // miss this content and its own `data-[slot=button]:` classes color it.
    expect(button).toHaveAttribute('data-slot', 'button');
    expect(button).toHaveClass(
      'group-data-[variant=tinted]/bubble:data-[slot=button]:text-foreground',
      'group-data-[variant=tinted]/bubble:data-[slot=button]:bg-[oklch(from_var(--primary)_0.93_calc(c*0.4)_h)]',
      '[button]:text-left',
    );

    const reply = screen.getByRole('status', { name: 'Reply' });
    expect(reply).toHaveTextContent('No reply chosen');
    const result = await agent.act({ steps: [{ ref: 'Talk to a human', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    await waitFor(() => expect(reply).toHaveTextContent('human, chosen by agent'));
  });

  it('lets a user class win on every part', async () => {
    await render(
      `<div t0BubbleGroup class="gap-6" data-testid="group">
         <div t0Bubble class="max-w-full" data-testid="bubble">
           <div t0BubbleContent class="rounded-none px-6">Hello</div>
           <div t0BubbleReactions class="bg-card px-3" data-testid="reactions">+1</div>
         </div>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('group')).toHaveClass('gap-6');
    expect(screen.getByTestId('group')).not.toHaveClass('gap-2');
    expect(screen.getByTestId('bubble')).toHaveClass('max-w-full');
    expect(screen.getByTestId('bubble')).not.toHaveClass('max-w-[80%]');
    expect(screen.getByText('Hello')).toHaveClass('rounded-none', 'px-6');
    expect(screen.getByText('Hello')).not.toHaveClass('rounded-xl');
    expect(screen.getByText('Hello')).not.toHaveClass('px-3');
    expect(screen.getByTestId('reactions')).toHaveClass('bg-card', 'px-3');
    expect(screen.getByTestId('reactions')).not.toHaveClass('bg-muted');
    expect(screen.getByTestId('reactions')).not.toHaveClass('px-1.5');
  });
});
