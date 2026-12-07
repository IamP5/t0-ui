import { render } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../testing/agent';
import { IconPreviewGrid } from './icon-preview-grid';

const bridge = probeBridge();

describe('IconPreviewGrid', () => {
  it('draws the sixteen lucide icons in shadcn order, each decorative, and no control', async () => {
    const { container } = await render(IconPreviewGrid);
    const icons = [...container.querySelectorAll('svg')];
    expect(icons.map((icon) => [...icon.classList].find((name) => name.startsWith('lucide-')))).toEqual([
      'lucide-copy',
      'lucide-circle-exclamation-point',
      'lucide-trash',
      'lucide-share',
      'lucide-shopping-bag',
      'lucide-ellipsis',
      'lucide-loader-circle',
      'lucide-plus',
      'lucide-minus',
      'lucide-arrow-left',
      'lucide-arrow-right',
      'lucide-check',
      'lucide-chevron-down',
      'lucide-chevron-right',
      'lucide-search',
      'lucide-settings',
    ]);
    for (const icon of icons) {
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(icon.childElementCount).toBeGreaterThan(0);
      expect(icon.parentElement).toHaveClass('size-8', 'rounded-md', 'ring', 'ring-border');
    }
    expect(container.querySelectorAll('button, a, input, select, textarea, [tabindex]')).toHaveLength(0);
  });

  it('is agent-ready, with nothing for an agent to use', async () => {
    const { fixture } = await render(IconPreviewGrid);
    const ready = await checkAgentReady(bridge, fixture, 'icon-preview-grid');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes, ready.natives, ready.claimed]).toEqual([0, 0, 0, 0]);
  });
});
