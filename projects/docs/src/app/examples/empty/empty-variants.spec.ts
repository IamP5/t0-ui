// The variant demos of the empty page, as a reader sees them: each empty state with its title and
// its media, the actions it offers, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { EmptyAvatarDemo } from './avatar-demo';
import { EmptyAvatarGroupDemo } from './avatar-group-demo';
import { EmptyBackgroundDemo } from './background-demo';
import { EmptyInputGroupDemo } from './input-group-demo';
import { EmptyOutlineDemo } from './outline-demo';
import { EmptyRevealDemo } from './reveal-demo';
import { EmptyRtlDemo } from './rtl-demo';

interface Drawn {
  readonly title: string;
  /** The media's variant, or null for a demo with no media. */
  readonly media: string | null;
  /** The name of every control, in the order the demo draws them. */
  readonly controls: readonly string[];
}

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, drawn: Drawn])[] = [
  ['empty-outline', EmptyOutlineDemo, { title: 'Cloud Storage Empty', media: 'icon', controls: ['Upload Files'] }],
  ['empty-background', EmptyBackgroundDemo, { title: 'No Notifications', media: 'icon', controls: ['Refresh'] }],
  ['empty-avatar', EmptyAvatarDemo, { title: 'User Offline', media: 'default', controls: ['Leave Message'] }],
  ['empty-avatar-group', EmptyAvatarGroupDemo, { title: 'No Team Members', media: 'default', controls: ['Invite Members'] }],
  ['empty-input-group', EmptyInputGroupDemo, { title: '404 - Not Found', media: null, controls: ['Search pages', 'Contact support'] }],
  ['empty-reveal', EmptyRevealDemo, { title: 'No Projects Yet', media: 'icon', controls: ['Create Project'] }],
  [
    'empty-rtl',
    EmptyRtlDemo,
    { title: 'لا توجد مشاريع بعد', media: 'icon', controls: ['إنشاء مشروع', 'استيراد مشروع', 'تعرف على المزيد'] },
  ],
];

const text = (element: Element | null) => element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

const drawn = (container: Element): Drawn => ({
  title: text(container.querySelector('[data-slot=empty-title]')),
  media: container.querySelector('[data-slot=empty-icon]')?.getAttribute('data-variant') ?? null,
  controls: [...container.querySelectorAll<HTMLElement>('button, a, input')].map(
    (control) => control.getAttribute('aria-label') ?? text(control),
  ),
});

describe('empty variant demos', () => {
  it.each(DEMOS)('%s draws its title, media and controls', async (_key, demo, expected) => {
    const { container } = await render(demo);
    expect(container.querySelector('[data-slot=empty]')).not.toBeNull();
    expect(drawn(container)).toEqual(expected);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries > 0).toBe(true);
    } finally {
      fixture.destroy();
    }
  });

  it('draws the outline demo with a dashed border', async () => {
    const { container } = await render(EmptyOutlineDemo);
    const empty = container.querySelector('[data-slot=empty]')!;
    expect(empty.classList).toContain('border');
    expect(empty.classList).toContain('border-dashed');
  });

  it('keeps the background of the background demo and fills its frame', async () => {
    const { container } = await render(EmptyBackgroundDemo);
    const empty = container.querySelector('[data-slot=empty]')!;
    expect(empty.classList).toContain('bg-muted/30');
    expect(empty.classList).toContain('h-full');
  });

  it('draws the avatar at 48 px in the avatar demo', async () => {
    const { container } = await render(EmptyAvatarDemo);
    const avatar = container.querySelector('[data-slot=avatar]')!;
    expect(avatar.classList).toContain('size-12');
    expect(avatar.classList).not.toContain('size-8');
  });

  it('draws three avatars at 48 px in the avatar group demo', async () => {
    const { container } = await render(EmptyAvatarGroupDemo);
    expect(container.querySelectorAll('[data-slot=avatar]')).toHaveLength(3);
    expect(container.querySelector('[data-slot=empty-icon] > div')!.className).toContain('*:data-[slot=avatar]:size-12');
  });

  it('reveals the media, the title, the description and the button one after the other', async () => {
    const { container } = await render(EmptyRevealDemo);
    const parts = [...container.querySelectorAll<HTMLElement>('.motion-reveal')];
    expect(parts.map((part) => part.getAttribute('data-slot'))).toEqual(['empty-icon', 'empty-title', 'empty-description', 'empty-content']);
    expect(parts.map((part) => part.style.getPropertyValue('--motion-index'))).toEqual(['0', '1', '2', '3']);
  });

  it('lets the reader type a search in the input group demo, and links to support', async () => {
    await render(EmptyInputGroupDemo);
    const search = screen.getByRole<HTMLInputElement>('textbox', { name: 'Search pages' });
    search.value = 'pricing';
    search.dispatchEvent(new Event('input'));
    expect(search.value).toBe('pricing');
    expect(screen.getByText('/').closest('[data-slot=kbd]')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Contact support' }).getAttribute('href')).toBe('#');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(EmptyRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const empty = container.querySelector('[data-slot=empty]')!;
    expect(empty.getAttribute('dir')).toBe('rtl');
    expect(drawn(container).title).toBe('אין פרויקטים עדיין');

    preview.language.set('en');
    fixture.detectChanges();
    expect(empty.getAttribute('dir')).toBe('ltr');
    expect(drawn(container).controls).toEqual(['Create Project', 'Import Project', 'Learn More']);
  });
});
