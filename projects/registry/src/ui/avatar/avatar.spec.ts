import { signal } from '@angular/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import type { AvatarLoadingStatusChange } from '@ui-sdk/angular/avatar';
import { Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from './avatar';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const imports = [Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage];

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
const person = `
  <span t0Avatar>
    <img t0AvatarImage src="/ada.png" alt="Ada Lovelace" />
    <span t0AvatarFallback>AL</span>
  </span>`;

describe('Avatar', () => {
  it('shows the fallback while the image loads, and the image once it has loaded', async () => {
    await render(person, { imports });
    const image = slot('avatar-image');
    expect(slot('avatar')).toHaveAttribute('data-loading-status', 'loading');
    expect(screen.getByText('AL')).not.toHaveAttribute('hidden');
    expect(screen.queryByRole('img', { name: 'Ada Lovelace' })).toBeNull();

    fireEvent.load(image);
    await waitFor(() => expect(slot('avatar')).toHaveAttribute('data-loading-status', 'loaded'));
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toBe(image);
    expect(screen.getByText('AL')).toHaveAttribute('hidden');
  });

  it('keeps the fallback when the image fails', async () => {
    await render(person, { imports });
    fireEvent.error(slot('avatar-image'));
    await waitFor(() => expect(slot('avatar')).toHaveAttribute('data-loading-status', 'error'));
    expect(screen.getByText('AL')).not.toHaveAttribute('hidden');
    expect(screen.queryByRole('img', { name: 'Ada Lovelace' })).toBeNull();
  });

  it('shows the fallback of an avatar that has no image', async () => {
    await render(`<span t0Avatar role="img" aria-label="Ada Lovelace"><span t0AvatarFallback aria-hidden="true">AL</span></span>`, { imports });
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toHaveAttribute('data-loading-status', 'idle');
    expect(screen.getByText('AL')).not.toHaveAttribute('hidden');
  });

  it('holds the fallback back for its delay', async () => {
    await render(
      `<span t0Avatar>
         <img t0AvatarImage src="/ada.png" alt="Ada Lovelace" />
         <span t0AvatarFallback [delay]="40">AL</span>
       </span>`,
      { imports },
    );
    expect(screen.getByText('AL')).toHaveAttribute('hidden');
    await waitFor(() => expect(screen.getByText('AL')).not.toHaveAttribute('hidden'));
  });

  it('tells the app each status change, with the reason first', async () => {
    const before: AvatarLoadingStatusChange[] = [];
    const after: string[] = [];
    await render(
      `<span t0Avatar (beforeLoadingStatusChange)="before.push($event)" (loadingStatusChange)="after.push($event)">
         <img t0AvatarImage src="/ada.png" alt="Ada Lovelace" />
         <span t0AvatarFallback>AL</span>
       </span>`,
      { imports, componentProperties: { before, after } },
    );
    fireEvent.error(slot('avatar-image'));
    await waitFor(() => expect(after.at(-1)).toBe('error'));
    expect(before.at(-1)).toMatchObject({ value: 'error', reason: 'image-error' });
  });

  it('reads its state from a template reference, so the fallback can say that the image failed', async () => {
    await render(
      `<span t0Avatar #avatar="t0Avatar">
         <img t0AvatarImage src="/ada.png" alt="Ada Lovelace" />
         <span t0AvatarFallback>{{ avatar.state().loadingStatus === 'error' ? '?' : 'AL' }}</span>
       </span>`,
      { imports },
    );
    expect(slot('avatar-fallback')).toHaveTextContent('AL');
    fireEvent.error(slot('avatar-image'));
    await waitFor(() => expect(slot('avatar-fallback')).toHaveTextContent('?'));
  });

  it('has the default size unless it is given one', async () => {
    await render(
      `<span t0Avatar aria-label="Plain"></span>
       <span t0Avatar size="sm" aria-label="Small"></span>
       <span t0Avatar size="lg" aria-label="Large"></span>`,
      { imports },
    );
    expect(screen.getByLabelText('Plain')).toHaveAttribute('data-size', 'default');
    expect(screen.getByLabelText('Small')).toHaveAttribute('data-size', 'sm');
    expect(screen.getByLabelText('Large')).toHaveAttribute('data-size', 'lg');
  });

  it('puts a badge on the avatar and a count after the avatars of a group', async () => {
    await render(
      `<div t0AvatarGroup>
         <span t0Avatar role="img" aria-label="Ada Lovelace">
           <span t0AvatarFallback aria-hidden="true">AL</span>
           <span t0AvatarBadge></span>
         </span>
         <div t0AvatarGroupCount>+3</div>
       </div>`,
      { imports },
    );
    const group = slot('avatar-group');
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toContainElement(slot('avatar-badge'));
    expect(group).toContainElement(slot('avatar'));
    expect(group.lastElementChild).toBe(screen.getByText('+3'));
    expect(screen.getByText('+3')).toHaveAttribute('data-slot', 'avatar-group-count');
  });

  it('lets a user class win on every part', async () => {
    await render(
      `<div t0AvatarGroup class="-space-x-1">
         <span t0Avatar class="size-12">
           <img t0AvatarImage src="/ada.png" alt="Ada Lovelace" class="rounded-lg" />
           <span t0AvatarFallback class="bg-primary">AL</span>
           <span t0AvatarBadge class="bg-green-600"></span>
         </span>
         <div t0AvatarGroupCount class="size-12">+3</div>
       </div>`,
      { imports },
    );
    const won = (name: string, user: string, own: string) => {
      expect(slot(name)).toHaveClass(user);
      expect(slot(name)).not.toHaveClass(own);
    };
    won('avatar-group', '-space-x-1', '-space-x-2');
    won('avatar', 'size-12', 'size-8');
    won('avatar-image', 'rounded-lg', 'rounded-full');
    won('avatar-fallback', 'bg-primary', 'bg-muted');
    won('avatar-badge', 'bg-green-600', 'bg-primary');
    won('avatar-group-count', 'size-12', 'size-8');
  });

  it('shows an agent each avatar by name, and lets it press the one that is a button', async () => {
    const opened = signal('No profile is open');
    await render(
      `<span t0Avatar>
         <img t0AvatarImage src="/ada.png" alt="Ada Lovelace" />
         <span t0AvatarFallback>AL</span>
       </span>
       <span t0Avatar role="img" aria-label="Grace Hopper"><span t0AvatarFallback aria-hidden="true">GH</span></span>
       <button t0Avatar type="button" aria-label="Open the profile of Linus" (click)="opened.set('The profile of Linus is open')">
         <img t0AvatarImage src="/linus.png" alt="" />
         <span t0AvatarFallback aria-hidden="true">LT</span>
       </button>
       <output aria-label="Profile">{{ opened() }}</output>`,
      { imports, componentProperties: { opened } },
    );
    const entries = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map(({ component, label, actions }) => [component, label, actions])).toEqual([
      ['avatar', 'Ada Lovelace', []],
      ['avatar', 'Grace Hopper', []],
      ['avatar', 'Open the profile of Linus', ['press']],
    ]);

    const profile = screen.getByRole('status', { name: 'Profile' });
    expect(profile).toHaveTextContent('No profile is open');
    const pressed = await agent.act({ steps: [{ ref: 'Open the profile of Linus', action: 'press' }] });
    expect(pressed.ok, pressed.error?.message).toBe(true);
    await waitFor(() => expect(profile).toHaveTextContent('The profile of Linus is open'));

    // An avatar that is not a button shows a person. There is nothing on it to press.
    const refused = await agent.act({ steps: [{ ref: 'Ada Lovelace', action: 'press' }] });
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toMatch(/has nothing to press now\./);
    expect(profile).toHaveTextContent('The profile of Linus is open');
  });
});
