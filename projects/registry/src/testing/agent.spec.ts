// K5 checks every control of a page, past the 100 components a snapshot of ui-sdk's bridge lists.
// This file sits under src because `ng test registry` finds specs only there.
import { Component, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Button } from '@/components/ui/button/button';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { agentEntries, checkAgentReady, pageEntries, probeBridge, type AgentReady } from '../../testing/agent';
import { scaled } from '../../testing/timeouts';

const TIMEOUT_MS = scaled(30_000);

// One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
const bridge = probeBridge();

const page = (template: string): Type<unknown> => Component({ imports: [Button, Field, FieldLabel, Input], template })(class {});

/** `count` buttons named "Save item 1" and up. `rename` gives the inner HTML of the ones it knows. */
const buttons = (count: number, rename: Record<number, string> = {}) =>
  page(Array.from({ length: count }, (_, index) => `<button t0Button>${rename[index + 1] ?? `Save item ${index + 1}`}</button>`).join(''));

async function run(component: Type<unknown>, read: (result: AgentReady, root: HTMLElement) => void | Promise<void>): Promise<void> {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  await fixture.whenStable();
  try {
    await read(await checkAgentReady(bridge, fixture, 'page'), fixture.nativeElement as HTMLElement);
  } finally {
    fixture.destroy();
  }
}

describe('K5 on a page with more than 100 components', () => {
  it('counts every entry and sends a step for each, where one snapshot lists 100', { timeout: TIMEOUT_MS }, async () => {
    await run(buttons(120), (result, root) => {
      expect(agentEntries(bridge.agent)).toHaveLength(100);
      expect(result.failures).toEqual([]);
      expect(result.entries).toBe(120);
      expect(result.probes).toBe(120);
      expect(result.natives).toBe(120);
      expect(root.querySelectorAll('[data-agent-hidden]')).toHaveLength(0);
    });
  });

  it('catches a control with no name past the 100th', { timeout: TIMEOUT_MS }, async () => {
    await run(buttons(120, { 110: '' }), (result) => {
      expect(result.failures).toEqual(['page: 1 button entry has no name.']);
    });
  });

  it('catches two controls past the 100th that share a name', { timeout: TIMEOUT_MS }, async () => {
    await run(buttons(120, { 105: 'Archive', 115: 'Archive' }), (result) => {
      expect(result.failures).toEqual(['page: "Archive" names 2 components when a step sends press: button "Archive", button "Archive".']);
    });
  });

  // A field is one entry and each button in it another, so the 100th entry is the 34th field and
  // its buttons are unread. A mark on that field would hide them.
  it('reads the controls inside a component that the first 100 end on', { timeout: TIMEOUT_MS }, async () => {
    const fields = (unnamed: number) =>
      page(
        Array.from({ length: 40 }, (_, index) => index + 1)
          .map(
            (row) =>
              `<div t0Field><label t0FieldLabel>Setting ${row}</label><input t0Input />` +
              `<button t0Button>${row === unnamed ? '' : `Clear ${row}`}</button><button t0Button>Reset ${row}</button></div>`,
          )
          .join(''),
      );
    await run(fields(0), (result, root) => {
      expect(agentEntries(bridge.agent).at(-1)?.label).toBe('Setting 34');
      expect(result.failures).toEqual([]);
      expect(result.entries).toBe(120);
      expect(root.querySelectorAll('[data-agent-hidden]')).toHaveLength(0);
    });
    await run(fields(34), (result) => {
      expect(result.entries).toBe(120);
      expect(result.failures).toEqual(['page: 1 button entry has no name.']);
    });
  });

  it('says how many components it could not read when the bridge keeps counting more', () => {
    const stuck = {
      snapshot: () => [
        { ref: 'x1', component: 'button', label: 'Save', actions: ['press'] },
        { ref: 'more', component: 'more', more: 5, use: 'query', actions: [] },
      ],
    };
    const { entries, unread } = pageEntries(stuck);
    expect(entries.map((entry) => entry.label)).toEqual(['Save']);
    expect(unread).toBe(5);
  });
});
