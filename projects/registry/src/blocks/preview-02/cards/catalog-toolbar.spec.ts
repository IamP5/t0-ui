// jsdom applies no stylesheet. Not covered: how the field stretches beside the button and the
// group, and the painted pressed state of a toggle.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { CatalogToolbar } from './catalog-toolbar';

const bridge = probeBridge();

const VIEWS = ['All Tracks', 'Releases', 'Top Earners'];

const pressed = () =>
  VIEWS.map((name) => [name, screen.getByRole('button', { name }).getAttribute('aria-pressed')]);

const act = async (ref: string, action: string, ...args: unknown[]) => {
  const result = await bridge.agent.act({ steps: [{ ref, action, args }] });
  expect(result.ok, result.error?.message).toBe(true);
  await settle();
};

describe('CatalogToolbar', () => {
  it('shows the search field, the upload button and the three views with Releases pressed', async () => {
    await render(CatalogToolbar);
    const search = screen.getByRole('textbox', { name: 'Search the catalog' });
    expect(search).toHaveAttribute('placeholder', 'Search releases or catalog...');
    expect(search.closest('[data-slot="input-group"]')?.querySelector('[data-slot="input-group-addon"] svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    const upload = screen.getByRole('button', { name: 'Upload New Release' });
    expect(upload).toHaveAttribute('data-variant', 'default');
    expect(upload.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    const group = screen.getByRole('group', { name: 'Catalog view' });
    expect(group).toHaveAttribute('data-variant', 'outline');
    expect(pressed()).toEqual([
      ['All Tracks', 'false'],
      ['Releases', 'true'],
      ['Top Earners', 'false'],
    ]);
  });

  it('is agent-ready: the field, the button and the group with its three toggles', async () => {
    const { fixture } = await render(CatalogToolbar);
    const ready = await checkAgentReady(bridge, fixture, 'catalog-toolbar');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([6, 8]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['input', 'Search the catalog'],
      ['button', 'Upload New Release'],
      ['toggle', 'Catalog view'],
      ['toggle', 'All Tracks'],
      ['toggle', 'Releases'],
      ['toggle', 'Top Earners'],
    ]);
  });

  it('takes a search that a person types', async () => {
    const user = userEvent.setup();
    await render(CatalogToolbar);
    const search = screen.getByRole<HTMLInputElement>('textbox', { name: 'Search the catalog' });
    await user.type(search, 'Horizons');
    expect(search.value).toBe('Horizons');
  });

  it('takes a search that an agent fills, and clears it', async () => {
    await render(CatalogToolbar);
    const search = screen.getByRole<HTMLInputElement>('textbox', { name: 'Search the catalog' });
    await act('Search the catalog', 'setValue', 'Synthetic');
    expect(search.value).toBe('Synthetic');
    await act('Search the catalog', 'clear');
    expect(search.value).toBe('');
  });

  it('switches to Top Earners when an agent picks it, and keeps one view pressed', async () => {
    await render(CatalogToolbar);
    await act('Catalog view', 'setValue', ['top-earners']);
    expect(pressed()).toEqual([
      ['All Tracks', 'false'],
      ['Releases', 'false'],
      ['Top Earners', 'true'],
    ]);
  });

  it('switches to All Tracks on a click, and moves along the group with the arrow keys and Space', async () => {
    const user = userEvent.setup();
    await render(CatalogToolbar);
    await user.click(screen.getByRole('button', { name: 'All Tracks' }));
    expect(pressed()).toEqual([
      ['All Tracks', 'true'],
      ['Releases', 'false'],
      ['Top Earners', 'false'],
    ]);
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Top Earners' })).toHaveFocus();
    await user.keyboard(' ');
    expect(pressed()).toEqual([
      ['All Tracks', 'false'],
      ['Releases', 'false'],
      ['Top Earners', 'true'],
    ]);
  });

  it('lets an agent press Upload New Release by its name', async () => {
    await render(CatalogToolbar);
    await act('Upload New Release', 'press');
  });
});
