import '../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { queryAllByRole, screen } from '@testing-library/angular';
import { routes } from '../app.routes';
import { exampleNames, examples } from './index';

const CONTROL_ROLES = [
  'button',
  'checkbox',
  'combobox',
  'link',
  'listbox',
  'radio',
  'radiogroup',
  'slider',
  'spinbutton',
  'switch',
  'tab',
  'textbox',
] as const;

describe('component demos', () => {
  it.each(exampleNames)('%s demo renders with a name on every control', async (name) => {
    const fixture = TestBed.createComponent(await examples[name].component());
    fixture.detectChanges();
    await fixture.whenStable();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.childElementCount, `${name} demo rendered nothing`).toBeGreaterThan(0);
    for (const role of CONTROL_ROLES) {
      const unnamed = queryAllByRole(host, role, { name: (accessibleName) => !accessibleName });
      expect(unnamed, `${name} demo has a ${role} with no accessible name`).toEqual([]);
    }
  });

  it.each(exampleNames)('%s demo source follows the file contract', async (name) => {
    const source = await examples[name].source();
    expect(source).toContain(`selector: 'docs-${name}-demo'`);
    expect(source).not.toContain('${');
  });
});

describe('/components/:name', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it('shows the demo, the install command and the source', async () => {
    const harness = await RouterTestingHarness.create('/components/dialog');
    await harness.fixture.whenStable();

    expect(screen.getByRole('heading', { level: 1, name: 'Dialog' })).toBeTruthy();
    expect(screen.getByLabelText('Install').textContent).toBe('npx shadcn@4.24.1 add @t0/dialog');
    expect(screen.getByRole('button', { name: 'Edit profile' })).toBeTruthy();
    expect(screen.getByLabelText('Source').textContent).toContain('docs-dialog-demo');
  });

  it('says so when no component has the name', async () => {
    const harness = await RouterTestingHarness.create('/components/nope');
    await harness.fixture.whenStable();

    expect(screen.getByRole('heading', { level: 1, name: 'Component not found' })).toBeTruthy();
  });
});
