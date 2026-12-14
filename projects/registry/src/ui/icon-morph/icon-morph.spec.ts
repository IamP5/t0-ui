import { PLATFORM_ID } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Button } from '@/components/ui/button/button';
import { IconMorph } from './icon-morph';

const agent = createAgent();
const lines = (container: Element) => [...container.querySelectorAll<SVGPathElement>('path')];

describe('IconMorph', () => {
  it('draws the lines of the pair, and moves the same lines to the second state', async () => {
    const { container, rerender, fixture } = await render(`<svg t0IconMorph pair="menu-close" [state]="open" />`, {
      imports: [IconMorph],
      componentProperties: { open: false },
    });
    const before = lines(container);
    expect(before.map((line) => line.getAttribute('d'))).toEqual(['M4 5h16', 'M4 12h16', 'M4 19h16']);
    expect(before.map((line) => line.style.rotate)).toEqual(['', '', '']);
    await rerender({ componentProperties: { open: true } });
    await fixture.whenStable();
    expect(lines(container)).toEqual(before);
    expect(before.map((line) => line.style.rotate)).toEqual(['45deg', '', '-45deg']);
    expect(before.map((line) => line.style.opacity)).toEqual(['', '0', '']);
  });

  it('draws another pair with new lines, so none of them moves', async () => {
    const { container, rerender, fixture } = await render(`<svg t0IconMorph [pair]="pair" />`, {
      imports: [IconMorph],
      componentProperties: { pair: 'plus-minus' },
    });
    const before = lines(container);
    await rerender({ componentProperties: { pair: 'plus-close' } });
    await fixture.whenStable();
    expect(lines(container)).toHaveLength(2);
    expect(lines(container).some((line) => before.includes(line))).toBe(false);
  });

  it('keeps an attribute and a class the app writes', async () => {
    const { container } = await render(`<svg t0IconMorph pair="play-pause" stroke-width="1.5" class="size-6" />`, { imports: [IconMorph] });
    const icon = container.querySelector('svg')!;
    expect(icon).toHaveAttribute('stroke-width', '1.5');
    expect(icon).toHaveClass('size-6', 'shrink-0');
  });

  it('draws its state on the server', async () => {
    const { container } = await render(`<svg t0IconMorph pair="plus-minus" state />`, {
      imports: [IconMorph],
      providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
    });
    expect(lines(container).map((line) => line.style.rotate)).toEqual(['', '90deg']);
  });

  it('adds nothing to the name of its button, which an agent presses', async () => {
    const press = vi.fn();
    await render(`<button t0Button aria-label="Play" (action)="press()"><svg t0IconMorph pair="play-pause" /></button>`, {
      imports: [Button, IconMorph],
      componentProperties: { press },
    });
    expect(screen.getByRole('button', { name: 'Play' })).toBeVisible();
    expect(screen.queryByRole('img')).toBeNull();
    const entries = agent.snapshot().filter((entry) => !entry.offPage && entry.ref);
    expect(entries.map((entry) => entry.label)).toContain('Play');
    const result = await agent.act({ steps: [{ ref: 'Play', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(press).toHaveBeenCalledOnce();
  });
});
