import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { DEFAULT_PREVIEW_CONTEXT, PREVIEW_CONTEXT, type PreviewContext } from '@/blocks/preview-context';
import { checkAgentReady, probeBridge } from '../../../../testing/agent';
import { StyleOverview } from './style-overview';
import { PAGE_TEXT } from '../../../../testing/announcers';

const bridge = probeBridge();

const VARIANTS = [
  '--background',
  '--foreground',
  '--primary',
  '--secondary',
  '--muted',
  '--accent',
  '--border',
  '--chart-1',
  '--chart-2',
  '--chart-3',
  '--chart-4',
  '--chart-5',
];

const renderWith = (context: Partial<PreviewContext>) =>
  render(StyleOverview, {
    providers: [{ provide: PREVIEW_CONTEXT, useValue: signal({ ...DEFAULT_PREVIEW_CONTEXT, ...context }) }],
  });

describe('StyleOverview', () => {
  it('shows the default style and font, the sample text, and twelve named swatches', async () => {
    const { container } = await render(StyleOverview);
    expect(screen.getByText('Default - Geist')).toHaveClass('font-heading');
    expect(
      screen.getByText(
        'Designers love packing quirky glyphs into test phrases. This is a preview of the typography styles.',
      ),
    ).toBeVisible();
    const swatches = [...container.querySelectorAll<HTMLElement>('.aspect-square')];
    expect(swatches.map((swatch) => swatch.style.getPropertyValue('--color'))).toEqual(
      VARIANTS.map((variant) => `var(${variant})`),
    );
    expect(swatches.map((swatch) => swatch.nextElementSibling?.textContent?.trim())).toEqual(VARIANTS);
    expect(container.querySelectorAll('button, a, input, select, textarea, [tabindex]')).toHaveLength(0);
  });

  it('shows the style title and the body font of the page that hosts it', async () => {
    await renderWith({ styleTitle: 'Nova', font: 'Inter' });
    expect(screen.getByText('Nova - Inter')).toBeVisible();
    expect(screen.queryByText('Default - Geist', PAGE_TEXT)).toBeNull();
  });

  it('shows the heading font in place of the body font when the page sets one', async () => {
    await renderWith({ styleTitle: 'Nova', font: 'Inter', fontHeading: 'Playfair Display' });
    expect(screen.getByText('Nova - Playfair Display')).toBeVisible();
  });

  it('is agent-ready, with nothing for an agent to use', async () => {
    const { fixture } = await render(StyleOverview);
    const ready = await checkAgentReady(bridge, fixture, 'style-overview');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes, ready.natives, ready.claimed]).toEqual([0, 0, 0, 0]);
  });
});
