import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { AspectRatio } from './aspect-ratio';

const imports = [AspectRatio];
const agent = createAgent();

describe('AspectRatio', () => {
  it('sets the ratio as --ratio and reads it with aspect-(--ratio)', async () => {
    await render(`<div t0AspectRatio [ratio]="16 / 9" data-testid="box"></div>`, { imports });
    const box = screen.getByTestId('box');
    expect(box).toHaveAttribute('data-slot', 'aspect-ratio');
    expect(box).toHaveClass('relative', 'aspect-(--ratio)');
    expect(box.style.getPropertyValue('--ratio')).toBe(String(16 / 9));
  });

  it('follows a ratio that changes', async () => {
    @Component({
      imports,
      template: `<div t0AspectRatio [ratio]="ratio()" data-testid="box"></div>`,
    })
    class Host {
      readonly ratio = signal(1);
    }
    const { fixture } = await render(Host);
    const box = screen.getByTestId('box');
    expect(box.style.getPropertyValue('--ratio')).toBe('1');
    fixture.componentInstance.ratio.set(9 / 16);
    fixture.detectChanges();
    expect(box.style.getPropertyValue('--ratio')).toBe(String(9 / 16));
  });

  it('keeps its content and lets a user class win', async () => {
    await render(
      `<div t0AspectRatio [ratio]="1" class="static w-full max-w-sm rounded-lg bg-muted" data-testid="box"><img alt="Photo" /></div>`,
      { imports },
    );
    const box = screen.getByTestId('box');
    expect(box).toHaveClass('static', 'w-full', 'max-w-sm', 'rounded-lg', 'bg-muted', 'aspect-(--ratio)');
    expect(box).not.toHaveClass('relative');
    expect(box).toContainElement(screen.getByRole('img', { name: 'Photo' }));
  });

  it('adds no role and no name, so what is inside says what it is', async () => {
    await render(`<div t0AspectRatio [ratio]="1" data-testid="box"></div>`, { imports });
    const box = screen.getByTestId('box');
    expect(box).not.toHaveAttribute('role');
    expect(box).not.toHaveAttribute('aria-label');
  });

  it('gives an agent nothing to act on', async () => {
    await render(`<div t0AspectRatio [ratio]="16 / 9"></div>`, { imports });
    expect(agent.snapshot().filter((entry) => !entry.offPage)).toEqual([]);
  });
});
