// The demos of the skeleton page, as a reader sees them: each draws its placeholder blocks with the sizes
// upstream gives them, none gives an agent anything to act on (K5), and the RTL demo follows the frame's language.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { SkeletonDemo } from '../skeleton-demo';
import { SkeletonAvatarDemo } from './avatar-demo';
import { SkeletonCardDemo } from './card-demo';
import { SkeletonFormDemo } from './form-demo';
import { SkeletonRtlDemo } from './rtl-demo';
import { SkeletonShimmerDemo } from './shimmer-demo';
import { SkeletonTableDemo } from './table-demo';
import { SkeletonTextDemo } from './text-demo';

const row = ['h-4 flex-1', 'h-4 w-24', 'h-4 w-20'];

// The size classes of every skeleton of each demo, in the order the demo draws them.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, blocks: readonly string[]])[] = [
  ['skeleton', SkeletonDemo, ['h-12 w-12 rounded-full', 'h-4 w-[250px]', 'h-4 w-[200px]']],
  ['skeleton-avatar', SkeletonAvatarDemo, ['size-10 shrink-0 rounded-full', 'h-4 w-[150px]', 'h-4 w-[100px]']],
  ['skeleton-card', SkeletonCardDemo, ['h-4 w-2/3', 'h-4 w-1/2', 'aspect-video w-full']],
  ['skeleton-text', SkeletonTextDemo, ['h-4 w-full', 'h-4 w-full', 'h-4 w-3/4']],
  ['skeleton-form', SkeletonFormDemo, ['h-4 w-20', 'h-8 w-full', 'h-4 w-24', 'h-8 w-full', 'h-8 w-24']],
  ['skeleton-table', SkeletonTableDemo, [...row, ...row, ...row, ...row, ...row]],
  ['skeleton-shimmer', SkeletonShimmerDemo, ['size-10 shrink-0 rounded-full', 'h-4 w-[150px]', 'h-4 w-[100px]', 'aspect-video w-full']],
  ['skeleton-rtl', SkeletonRtlDemo, ['h-12 w-12 rounded-full', 'h-4 w-[250px]', 'h-4 w-[200px]']],
];

const blocksOf = (container: Element) => [...container.querySelectorAll<HTMLElement>('[t0Skeleton]')];

describe('skeleton page demos', () => {
  it.each(DEMOS)('%s draws its blocks with their sizes', async (key, demo, blocks) => {
    const { container } = await render(demo);
    const drawn = blocksOf(container);
    expect(drawn).toHaveLength(blocks.length);
    drawn.forEach((block, index) => {
      expect(block.getAttribute('data-slot')).toBe('skeleton');
      expect(block.classList).toContain(key === 'skeleton-shimmer' ? 'shimmer' : 'motion-pulse');
      for (const token of blocks[index].split(' ')) expect(block.classList).toContain(token);
    });
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready and gives an agent nothing to act on', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBe(0);
    } finally {
      fixture.destroy();
    }
  });

  it('draws the card demo inside a card, a header over the image block', async () => {
    const { container } = await render(SkeletonCardDemo);
    const card = container.querySelector('[data-slot="card"]')!;
    expect(card.querySelectorAll('[data-slot="card-header"] [t0Skeleton]')).toHaveLength(2);
    expect(card.querySelector('[data-slot="card-content"] [t0Skeleton]')!.classList).toContain('aspect-video');
  });

  it('draws the RTL demo right to left by default, and follows the language of its frame', async () => {
    const preview = new PreviewLanguage();
    const { container, fixture } = await render(SkeletonRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('div')!;
    expect(root.getAttribute('dir')).toBe('rtl');

    preview.language.set('he');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('rtl');

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
  });
});
