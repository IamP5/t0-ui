import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { createScrollAreaController } from '@ui-sdk/angular/scroll-area';
import { Button } from '@/components/ui/button/button';
import { ScrollArea, ScrollAreaScrollbar } from './scroll-area';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const imports = [Button, ScrollArea, ScrollAreaScrollbar];
const slot = (name: string) => document.querySelectorAll(`[data-slot="${name}"]`);

// jsdom has no layout, so a viewport reports the sizes given here.
const viewportSize = (name: 'scrollHeight' | 'clientHeight', px: number) =>
  vi.spyOn(HTMLElement.prototype, name, 'get').mockImplementation(function (this: HTMLElement) {
    return this.dataset['slot'] === 'scroll-area-viewport' ? px : 0;
  });
const overflowDown = () => {
  viewportSize('scrollHeight', 400);
  viewportSize('clientHeight', 100);
};

describe('ScrollArea', () => {
  afterEach(() => vi.restoreAllMocks());

  it('puts its content in a viewport, with a vertical scrollbar, a thumb and a corner beside it', async () => {
    await render(`<div t0ScrollArea><p>Tags</p></div>`, { imports });
    const [root] = slot('scroll-area');
    const [viewport] = slot('scroll-area-viewport');
    const [content] = slot('scroll-area-content');
    const scrollbars = slot('scroll-area-scrollbar');
    expect(content).toContainElement(screen.getByText('Tags'));
    expect(viewport).toContainElement(content as HTMLElement);
    expect(scrollbars).toHaveLength(1);
    expect(scrollbars[0]).toHaveAttribute('data-orientation', 'vertical');
    expect(scrollbars[0]!.parentElement).toBe(root);
    expect(slot('scroll-area-thumb')[0]!.parentElement).toBe(scrollbars[0]);
    expect(slot('scroll-area-corner')[0]!.parentElement).toBe(root);
  });

  it('names the viewport as a region with `label`, and adds no landmark without it', async () => {
    await render(
      `<div t0ScrollArea label="Tags"><p>One</p></div>
       <div t0ScrollArea><p>Two</p></div>`,
      { imports },
    );
    const regions = screen.getAllByRole('region');
    expect(regions).toHaveLength(1);
    expect(regions[0]).toBe(slot('scroll-area-viewport')[0]);
    expect(regions[0]).toHaveAccessibleName('Tags');
    expect(slot('scroll-area-viewport')[1]).not.toHaveAttribute('aria-label');
  });

  it('hides its scrollbars and corner from assistive technology', async () => {
    await render(`<div t0ScrollArea><p>Tags</p></div>`, { imports });
    expect(slot('scroll-area-scrollbar')[0]).toHaveAttribute('aria-hidden', 'true');
    expect(slot('scroll-area-corner')[0]).toHaveAttribute('aria-hidden', 'true');
  });

  it('places a horizontal scrollbar a user adds beside the viewport, not inside the content', async () => {
    await render(
      `<div t0ScrollArea>
         <p>Artwork</p>
         <div t0ScrollAreaScrollbar orientation="horizontal"></div>
       </div>`,
      { imports },
    );
    const [root] = slot('scroll-area');
    const scrollbars = [...slot('scroll-area-scrollbar')];
    expect(scrollbars.map((bar) => bar.getAttribute('data-orientation'))).toEqual(['vertical', 'horizontal']);
    for (const bar of scrollbars) expect(bar.parentElement).toBe(root);
    expect(slot('scroll-area-viewport')[0]).not.toContainElement(scrollbars[1] as HTMLElement);
    expect(slot('scroll-area-thumb')).toHaveLength(2);
  });

  it('shows the scrollbar of content that overflows with type="auto", and waits for the pointer by default', async () => {
    overflowDown();
    await render(
      `<div t0ScrollArea type="auto"><p>One</p></div>
       <div t0ScrollArea><p>Two</p></div>`,
      { imports },
    );
    const [auto, hover] = slot('scroll-area-scrollbar');
    await vi.waitFor(() => expect(auto).toHaveAttribute('data-visible'));
    expect(hover).not.toHaveAttribute('data-visible');
  });

  it('follows a type that changes after the first render', async () => {
    overflowDown();
    const { rerender } = await render(`<div t0ScrollArea [type]="type"><p>Tags</p></div>`, {
      imports,
      componentProperties: { type: 'scroll' },
    });
    const [bar] = slot('scroll-area-scrollbar');
    expect(bar).not.toHaveAttribute('data-visible');
    await rerender({ componentProperties: { type: 'always' } });
    await vi.waitFor(() => expect(bar).toHaveAttribute('data-visible'));
  });

  it('sticks to the end with stickToEnd, and tells its controller', async () => {
    const controller = createScrollAreaController();
    await render(`<div t0ScrollArea stickToEnd [controller]="controller"><p>Log</p></div>`, {
      imports,
      componentProperties: { controller },
    });
    expect(slot('scroll-area')[0]).toHaveAttribute('data-sticking');
    expect(controller.isSticking()).toBe(true);
  });

  it('marks its viewport with data-fade while `fade` is true, and takes the axis from the overflow', async () => {
    overflowDown();
    const { fixture, rerender } = await render(`<div t0ScrollArea [fade]="fade"><p>Tags</p></div>`, {
      imports,
      componentProperties: { fade: false },
    });
    const viewport = slot('scroll-area-viewport')[0]!;
    expect(viewport).not.toHaveAttribute('data-fade');
    await rerender({ componentProperties: { fade: true } });
    await fixture.whenStable();
    expect(viewport).toHaveAttribute('data-fade', '');
    await vi.waitFor(() => expect(viewport).toHaveAttribute('data-overflow-y'));
    expect(viewport).not.toHaveAttribute('data-overflow-x');
    expect(viewport).toHaveClass('data-fade:data-overflow-y:scroll-fade', 'data-fade:focus-visible:scroll-fade-none');
  });

  it('lets a user class win on the root and on a scrollbar', async () => {
    await render(
      `<div t0ScrollArea class="absolute h-72">
         <p>Tags</p>
         <div t0ScrollAreaScrollbar orientation="horizontal" class="p-1"></div>
       </div>`,
      { imports },
    );
    const [root] = slot('scroll-area');
    expect(root).toHaveClass('absolute', 'h-72');
    expect(root).not.toHaveClass('relative');
    const bar = slot('scroll-area-scrollbar')[1];
    expect(bar).toHaveClass('p-1', 'touch-none');
    expect(bar).not.toHaveClass('p-px');
  });

  it('shows an agent a named scroll area with no action of its own, and lets it press the controls inside', async () => {
    await render(
      `<div t0ScrollArea label="Release tags" class="h-72 w-48">
         <button t0Button variant="ghost" (click)="copied = 'beta.2'">Copy v1.2.0-beta.2</button>
         <button t0Button variant="ghost" (click)="copied = 'beta.1'">Copy v1.2.0-beta.1</button>
       </div>
       <output>Copied {{ copied }}</output>`,
      { imports, componentProperties: { copied: 'nothing' } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label, entry.actions])).toEqual([
      ['scroll-area', 'Release tags', []],
      ['button', 'Copy v1.2.0-beta.2', ['press']],
      ['button', 'Copy v1.2.0-beta.1', ['press']],
    ]);
    const region = screen.getByRole('region', { name: 'Release tags' });
    expect(region).toContainElement(screen.getByRole('button', { name: 'Copy v1.2.0-beta.2' }));
    expect(screen.getByText('Copied nothing')).toBeInTheDocument();

    const first = await agent.act({ steps: [{ ref: 'Copy v1.2.0-beta.2', action: 'press' }] });
    expect(first.ok, first.error?.message).toBe(true);
    expect(await screen.findByText('Copied beta.2')).toBeInTheDocument();

    const second = await agent.act({ steps: [{ ref: 'Copy v1.2.0-beta.1', action: 'press' }] });
    expect(second.ok, second.error?.message).toBe(true);
    expect(await screen.findByText('Copied beta.1')).toBeInTheDocument();
  });
});
