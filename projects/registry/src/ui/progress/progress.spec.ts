import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { Progress, ProgressLabel, ProgressValue } from './progress';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const imports = [Progress, ProgressLabel, ProgressValue];

const track = (bar: HTMLElement) => bar.querySelector('[data-slot="progress-track"]');
const indicator = (bar: HTMLElement) => bar.querySelector<HTMLElement>('[data-slot="progress-indicator"]');

describe('Progress', () => {
  it('is a progressbar named by its label, with its value in words and as a width', async () => {
    await render(
      `<div t0Progress [value]="40">
         <span t0ProgressLabel>Exporting video</span>
         <span t0ProgressValue></span>
       </div>`,
      { imports },
    );
    const bar = screen.getByRole('progressbar', { name: 'Exporting video' });
    expect(bar).toHaveAttribute('data-slot', 'progress');
    expect(bar).toHaveAttribute('aria-valuenow', '40');
    expect(bar).toHaveAttribute('aria-valuetext', '40%');
    expect(bar.querySelector('[data-slot="progress-value"]')).toHaveTextContent('40%');
    expect(indicator(bar)?.style.width).toBe('40%');
    expect(track(bar)).toContainElement(indicator(bar));
  });

  it('draws its own track after the content it is given', async () => {
    await render(`<div t0Progress [value]="40"><span t0ProgressLabel>Sync</span></div>`, { imports });
    const bar = screen.getByRole('progressbar', { name: 'Sync' });
    expect(bar.querySelectorAll('[data-slot="progress-track"]')).toHaveLength(1);
    expect(bar.lastElementChild).toBe(track(bar));
  });

  it('is indeterminate without a value, and with a null one', async () => {
    await render(
      `<div t0Progress aria-label="Connecting"></div>
       <div t0Progress [value]="null" aria-label="Waiting"></div>`,
      { imports },
    );
    for (const name of ['Connecting', 'Waiting']) {
      const bar = screen.getByRole('progressbar', { name });
      expect(bar).toHaveAttribute('data-indeterminate');
      expect(bar).not.toHaveAttribute('aria-valuenow');
      expect(indicator(bar)).toHaveAttribute('data-indeterminate');
      expect(indicator(bar)?.style.width).toBe('');
    }
  });

  it('follows a value that changes, and says when the task is done', async () => {
    const { rerender } = await render(`<div t0Progress [value]="value" aria-label="Upload"></div>`, {
      imports,
      componentProperties: { value: 13 },
    });
    const bar = screen.getByRole('progressbar', { name: 'Upload' });
    expect(bar).toHaveAttribute('data-progressing');
    await rerender({ componentProperties: { value: 100 } });
    expect(bar).toHaveAttribute('aria-valuenow', '100');
    expect(bar).toHaveAttribute('data-complete');
    expect(bar).not.toHaveAttribute('data-progressing');
    expect(indicator(bar)?.style.width).toBe('100%');
  });

  it('measures the value between min and max', async () => {
    await render(`<div t0Progress [value]="3" [min]="1" [max]="5" aria-label="Setup"></div>`, { imports });
    const bar = screen.getByRole('progressbar', { name: 'Setup' });
    expect(bar).toHaveAttribute('aria-valuemin', '1');
    expect(bar).toHaveAttribute('aria-valuemax', '5');
    expect(indicator(bar)?.style.width).toBe('50%');
  });

  it('formats the value for the Value part and for screen readers, in the locale it is given', async () => {
    await render(
      `<div t0Progress [value]="120" [max]="250" [format]="gigabytes" aria-label="Download">
         <span t0ProgressValue></span>
       </div>
       <div t0Progress [value]="45" [max]="60" [format]="left" aria-label="Backup">
         <span t0ProgressValue></span>
       </div>
       <div t0Progress [value]="87.5" [format]="precise" locale="de-DE" aria-label="Render">
         <span t0ProgressValue></span>
       </div>`,
      {
        imports,
        componentProperties: {
          gigabytes: { style: 'unit', unit: 'gigabyte' },
          left: (minutes: number) => `${60 - minutes} min left`,
          precise: { style: 'percent', maximumFractionDigits: 1 },
        },
      },
    );
    const text = (name: string) => {
      const bar = screen.getByRole('progressbar', { name });
      return [bar.getAttribute('aria-valuetext'), bar.querySelector('[data-slot="progress-value"]')?.textContent];
    };
    expect(text('Download')).toEqual(['120 GB', '120 GB']);
    expect(text('Backup')).toEqual(['15 min left', '15 min left']);
    // German writes a decimal comma and a no-break space before the percent sign.
    expect(text('Render')).toEqual(['87,5 %', '87,5 %']);
  });

  it('reads a value label to screen readers, and keeps the content given to the Value part', async () => {
    await render(
      `<div t0Progress [value]="3" [max]="12" [getValueLabel]="files" aria-label="Copying">
         <span t0ProgressValue>3 of 12</span>
       </div>`,
      { imports, componentProperties: { files: (value: number | null) => `${value} of 12 files` } },
    );
    const bar = screen.getByRole('progressbar', { name: 'Copying' });
    expect(bar).toHaveAttribute('aria-valuetext', '3 of 12 files');
    const value = bar.querySelector('[data-slot="progress-value"]');
    expect(value).toHaveTextContent('3 of 12');
    expect(value).toHaveAttribute('aria-hidden', 'true');
  });

  it('lets a user class win on the bar, the label and the value', async () => {
    await render(
      `<div t0Progress [value]="40" class="w-[60%] gap-1">
         <span t0ProgressLabel class="text-base">Upload</span>
         <span t0ProgressValue class="text-foreground"></span>
       </div>`,
      { imports },
    );
    const bar = screen.getByRole('progressbar', { name: 'Upload' });
    expect(bar).toHaveClass('flex', 'flex-wrap', 'w-[60%]', 'gap-1');
    expect(bar).not.toHaveClass('gap-3');
    expect(screen.getByText('Upload')).toHaveClass('text-base', 'font-medium');
    expect(screen.getByText('Upload')).not.toHaveClass('text-sm');
    expect(screen.getByText('40%')).toHaveClass('text-foreground', 'tabular-nums');
    expect(screen.getByText('40%')).not.toHaveClass('text-muted-foreground');
  });

  it('shows an agent each bar by name with its value and range, and offers it nothing to change', async () => {
    const { rerender } = await render(
      `<div t0Progress [value]="value"><span t0ProgressLabel>Upload</span></div>
       <div t0Progress [value]="3" [min]="1" [max]="5" aria-label="Setup"></div>
       <div t0Progress aria-label="Connecting"></div>`,
      { imports, componentProperties: { value: 13 } },
    );
    const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries()) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    const seen = () => entries().map(({ component, label, value, min, max, actions }) => [component, label, value, min, max, actions]);
    expect(seen()).toEqual([
      ['progress', 'Upload', 13, 0, 100, []],
      ['progress', 'Setup', 3, 1, 5, []],
      ['progress', 'Connecting', null, 0, 100, []],
    ]);

    // Progress shows the app's state. A person cannot change it, so an agent cannot either.
    const result = await agent.act({ steps: [{ ref: 'Upload', action: 'setValue', args: [50] }] });
    expect(result.ok).toBe(false);
    expect(result.error?.message).toMatch(/takes no setValue now\. It takes: nothing\./);
    expect(screen.getByRole('progressbar', { name: 'Upload' })).toHaveAttribute('aria-valuenow', '13');

    await rerender({ componentProperties: { value: 66 } });
    expect(seen()[0]).toEqual(['progress', 'Upload', 66, 0, 100, []]);
  });
});
