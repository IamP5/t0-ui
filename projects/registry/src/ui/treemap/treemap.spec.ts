import { Component, PLATFORM_ID, computed, signal, viewChild } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Treemap, TreemapButton, TreemapItem, TreemapLabel, TreemapValue } from './treemap';

const imports = [Treemap, TreemapButton, TreemapItem, TreemapLabel, TreemapValue];
const agent = createAgent();

interface Tile {
  readonly name: string;
  readonly value: number;
}
const LEVELS: Readonly<Record<string, readonly Tile[]>> = {
  '': [{ name: 'photos', value: 60 }, { name: 'music', value: 25 }, { name: 'mail', value: 15 }],
  photos: [{ name: 'beach', value: 30 }, { name: 'city', value: 10 }],
  music: [],
};

@Component({
  imports,
  template: `
    <ul t0Treemap aria-label="Files">
      @for (tile of shown(); track tile.name) {
        <li [t0TreemapItem]="tile.name" [value]="tile.value"><button t0TreemapButton (click)="open(tile.name)">{{ tile.name }}</button></li>
      }
    </ul>
    <button (click)="path.set(''); map().focusItem('photos')">Back</button>
  `,
})
class Files {
  readonly path = signal('');
  readonly removed = signal<readonly string[]>([]);
  readonly shown = computed(() => LEVELS[this.path()]!.filter(({ name }) => !this.removed().includes(name)));
  readonly map = viewChild.required(Treemap);
  readonly opened: string[] = [];

  open(name: string): void {
    this.opened.push(name);
    if (LEVELS[name]) this.path.set(name);
  }
}

const items = () => screen.getAllByRole('listitem').filter((item) => !item.inert);
/** The place of each tile on the page: x, y, width and height in percent. */
const places = () =>
  items().map((item) => ['x', 'y', 'width', 'height'].map((name) => Math.round(100 * Number(item.style.getPropertyValue(`--treemap-${name}`)))));
const tiles = (values: readonly (number | string)[]) =>
  `<ul t0Treemap aria-label="Sizes">${values.map((value, at) => `<li t0TreemapItem="${at}" value="${value}">Tile ${at}</li>`).join('')}</ul>`;
const button = (name: string) => screen.getByRole('button', { name });
const stops = () => screen.getAllByRole('button').filter((button) => button.tabIndex === 0 && button.closest('li:not([inert])')).map((button) => button.textContent!.trim());

describe('Treemap', () => {
  it('gives each tile its share of the area, and keeps the tiles close to a square', async () => {
    const values = [6, 6, 4, 3, 2, 2, 1];
    await render(tiles(values), { imports });
    const total = 24;
    const boxes = items().map((item) => ['x', 'y', 'width', 'height'].map((name) => Number(item.style.getPropertyValue(`--treemap-${name}`))));
    boxes.forEach(([x, y, width, height], at) => {
      expect(width! * height!).toBeCloseTo(values[at]! / total, 10);
      expect(Math.min(x!, y!)).toBeGreaterThanOrEqual(0);
      expect(Math.max(x! + width!, y! + height!)).toBeLessThanOrEqual(1 + 1e-9);
      const shape = (width! * 16) / (height! * 9);
      expect(Math.max(shape, 1 / shape)).toBeLessThan(3);
      for (const [a, b, c, d] of boxes.slice(at + 1)) {
        expect(Math.min(x! + width!, a! + c!) - Math.max(x!, a!) < 1e-9 || Math.min(y! + height!, b! + d!) - Math.max(y!, b!) < 1e-9).toBe(true);
      }
    });
  });

  it('places the tiles by value and keeps them in the order of the page', async () => {
    await render(tiles([15, 60, 25]), { imports });
    expect(items().map((item) => item.textContent)).toEqual(['Tile 0', 'Tile 1', 'Tile 2']);
    expect(places()).toEqual([[60, 63, 40, 38], [0, 0, 60, 100], [60, 0, 40, 63]]);
  });

  it('leaves out a tile with no value, a negative one or one that is no number', async () => {
    await render(tiles([0, 3, -4, 'much', 1]), { imports });
    expect(items().map((item) => item.textContent)).toEqual(['Tile 1', 'Tile 4']);
    expect(places()).toEqual([[0, 0, 75, 100], [75, 0, 25, 100]]);
  });

  it('draws one tile', async () => {
    await render(tiles([7]), { imports });
    expect(places()).toEqual([[0, 0, 100, 100]]);
  });

  it('draws values that are far apart', async () => {
    await render(tiles([1e12, 1e-6]), { imports });
    expect(places()[0]).toEqual([0, 0, 100, 100]);
    expect(items().map((item) => item.style.cssText).join(' ')).not.toMatch(/NaN|Infinity/);
  });

  it('draws the tiles on the server in the shape of the box', async () => {
    await render(tiles([60, 25, 15]), { imports, providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    expect(places()).toEqual([[0, 0, 60, 100], [60, 0, 40, 63], [60, 63, 40, 38]]);
    expect(items().some((item) => item.hasAttribute('data-starting-style'))).toBe(false);
  });

  it('takes the place of a new value', async () => {
    @Component({ imports, template: `<ul t0Treemap><li t0TreemapItem="a" [value]="a()">a</li><li t0TreemapItem="b" value="1">b</li></ul>` })
    class Changing {
      readonly a = signal(1);
    }
    const { fixture } = await render(Changing);
    expect(places()).toEqual([[0, 0, 50, 100], [50, 0, 50, 100]]);
    fixture.componentInstance.a.set(3);
    await fixture.whenStable();
    expect(places()).toEqual([[0, 0, 75, 100], [75, 0, 25, 100]]);
  });

  it('holds a treemap in a tile, each with its own tiles', async () => {
    await render(
      `<ul t0Treemap aria-label="Regions">
         <li t0TreemapItem="europe" value="3">Europe<ul t0Treemap aria-label="Europe"><li t0TreemapItem="spain" value="1">Spain</li></ul></li>
         <li t0TreemapItem="asia" value="1">Asia</li>
       </ul>`,
      { imports },
    );
    expect(places()).toEqual([[0, 0, 75, 100], [0, 0, 100, 100], [75, 0, 25, 100]]);
  });

  it('is one tab stop, and gives the focus to the tile that takes the place of the pressed one', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Files);
    expect(stops()).toEqual(['photos']);
    await user.tab();
    await user.keyboard('{End}');
    expect(button('mail')).toHaveFocus();
    expect(stops()).toEqual(['mail']);
    await user.keyboard('{Home}{Enter}');
    await fixture.whenStable();
    expect(button('beach')).toHaveFocus();
    expect(stops()).toEqual(['beach']);
    await user.click(button('Back'));
    await fixture.whenStable();
    expect(button('photos')).toHaveFocus();
  });

  it('gives the focus to the next tile when the one with the focus goes away, and to the one before at the end', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Files);
    await user.tab();
    fixture.componentInstance.removed.set(['photos']);
    await fixture.whenStable();
    expect(button('music')).toHaveFocus();
    await user.keyboard('{End}');
    fixture.componentInstance.removed.set(['photos', 'mail']);
    await fixture.whenStable();
    expect(button('music')).toHaveFocus();
    fixture.componentInstance.removed.set(['photos', 'mail', 'music']);
    await fixture.whenStable();
    expect(screen.getByRole('list', { name: 'Files' })).toHaveFocus();
  });

  it('passes the focus and the tab stop on when the value of a tile falls to 0', async () => {
    @Component({
      imports,
      template: `<ul t0Treemap aria-label="Sizes">
        <li t0TreemapItem="a" [value]="a()"><button t0TreemapButton>a</button></li>
        <li t0TreemapItem="b" value="2"><button t0TreemapButton>b</button></li>
        <li t0TreemapItem="c" [value]="c()"><button t0TreemapButton>c</button></li>
      </ul>`,
    })
    class Falling {
      readonly a = signal(3);
      readonly c = signal(1);
    }
    const user = userEvent.setup();
    const { fixture } = await render(Falling);
    await user.tab();
    expect(button('a')).toHaveFocus();
    fixture.componentInstance.a.set(0);
    await fixture.whenStable();
    expect(button('b')).toHaveFocus();
    expect(stops()).toEqual(['b']);
    await user.keyboard('{Home}');
    expect(button('b')).toHaveFocus();
    // One that is there again is a stop as before.
    fixture.componentInstance.a.set(4);
    await fixture.whenStable();
    await user.keyboard('{Home}');
    expect(button('a')).toHaveFocus();
    (document.activeElement as HTMLElement).blur();
    fixture.componentInstance.a.set(0);
    await fixture.whenStable();
    expect(stops()).toEqual(['b']);
  });

  it('leaves the focus where it is when a tile without it goes away', async () => {
    const { fixture } = await render(Files);
    button('Back').focus();
    fixture.componentInstance.removed.set(['photos']);
    await fixture.whenStable();
    expect(button('Back')).toHaveFocus();
    expect(stops()).toEqual(['music']);
  });

  it('shows an agent each button by its name, and lets it press one', async () => {
    const { fixture } = await render(Files);
    const entries = () => agent.snapshot().filter(({ component }) => component === 'treemap-button');
    expect(entries().map(({ label }) => label)).toEqual(['photos', 'music', 'mail']);
    expect(await agent.act({ steps: [{ ref: entries()[0]!.ref, action: 'click' }] })).toMatchObject({ ok: true });
    await fixture.whenStable();
    expect(fixture.componentInstance.opened).toEqual(['photos']);
    expect(entries().map(({ label }) => label)).toEqual(['beach', 'city']);
  });
});
