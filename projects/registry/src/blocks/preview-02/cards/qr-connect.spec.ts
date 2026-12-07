// jsdom has no camera and no QR decoder, so this checks the code's structure (size, version, finder
// patterns), not that a phone reads https://ledger.app/connect/jd-4829 from it.
import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { QrConnect } from './qr-connect';

const bridge = probeBridge();

function cells(d: string | null | undefined): Set<string> {
  return new Set([...(d ?? '').matchAll(/M (\d+) (\d+) l 1 0 0 1 -1 0 Z/g)].map(([, x, y]) => `${x},${y}`));
}

describe('QrConnect', () => {
  it('draws a 160px version 3 code on a white tile, with three finder patterns and every module filled once', async () => {
    const { container } = await render(QrConnect);
    const tile = container.querySelector('[data-slot="card-content"] > div');
    expect(tile).toHaveClass('rounded-xl', 'border', 'bg-white', 'p-4');
    const svg = tile!.querySelector('svg')!;
    expect([svg.getAttribute('width'), svg.getAttribute('height'), svg.getAttribute('viewBox')]).toEqual([
      '160',
      '160',
      '0 0 29 29',
    ]);
    const [light, dark] = [...svg.querySelectorAll('path')].map((path) => [path.getAttribute('fill'), path]);
    expect([light![0], dark![0]]).toEqual(['#FFFFFF', '#000000']);
    const on = cells((dark![1] as SVGPathElement).getAttribute('d'));
    const off = cells((light![1] as SVGPathElement).getAttribute('d'));
    expect(on.size + off.size).toBe(29 * 29);
    expect([...on].filter((cell) => off.has(cell))).toEqual([]);
    for (const [left, top] of [
      [0, 0],
      [22, 0],
      [0, 22],
    ]) {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const ring = Math.max(Math.abs(x - 3), Math.abs(y - 3));
          expect(on.has(`${left + x},${top + y}`), `finder at ${left},${top}: module ${x},${y}`).toBe(ring !== 2);
        }
      }
    }
  });

  it('puts the title and the description under the code, then the full-width "Got it" button', async () => {
    const { container } = await render(QrConnect);
    const slots = [...container.querySelectorAll('[data-slot="card"] > [data-slot]')].map((part) =>
      part.getAttribute('data-slot'),
    );
    expect(slots).toEqual(['card-content', 'card-header', 'card-footer']);
    expect(container.querySelector('[data-slot="card-header"]')).toHaveClass('text-center');
    expect(screen.getByText('Scan to connect your mobile device')).toBeVisible();
    expect(screen.getByText('Open the Ledger mobile app and scan this code to link your device.')).toBeVisible();
    const button = screen.getByRole('button', { name: 'Got it' });
    expect(button).toHaveAttribute('data-variant', 'secondary');
    expect(button).toHaveClass('w-full');
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(QrConnect);
    const ready = await checkAgentReady(bridge, fixture, 'qr-connect');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 1]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([['button', 'Got it']]);
  });

  it('lets an agent press "Got it" by its text', async () => {
    await render(QrConnect);
    const result = await bridge.agent.act({ steps: [{ ref: 'Got it', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
