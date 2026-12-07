import { cn, override } from './utils';

describe('cn', () => {
  it('lets a later Tailwind class win over an earlier conflicting one', () => {
    expect(cn('px-4 py-2', 'px-2')).toBe('py-2 px-2');
  });

  it('keeps a class that has a variant the later class lacks', () => {
    expect(cn('gap-4 has-data-[size=xs]:gap-2', 'gap-0')).toBe('has-data-[size=xs]:gap-2 gap-0');
  });
});

describe('override', () => {
  const own = 'flex gap-4 has-data-[size=sm]:gap-2.5 has-data-[size=xs]:gap-2';

  it('returns the classes of the component when the consumer passes none', () => {
    expect(override(own, '')).toBe(own);
    expect(override(['flex', false, 'gap-4'], undefined)).toBe('flex gap-4');
  });

  it('replaces every class of the component for the same property, whatever variant it has', () => {
    expect(override(own, 'gap-0')).toBe('flex gap-0');
  });

  it('replaces only the classes that apply where the class of the consumer applies', () => {
    expect(override('bg-background hover:bg-muted dark:hover:bg-input/50 focus:bg-muted', 'hover:bg-accent')).toBe(
      'bg-background focus:bg-muted hover:bg-accent',
    );
  });

  it('keeps a class that also sets a property the class of the consumer does not', () => {
    expect(override('data-[size=lg]:size-10', 'h-8')).toBe('data-[size=lg]:size-10 h-8');
    expect(override('in-data-[slot=menu]:p-0', 'px-1')).toBe('in-data-[slot=menu]:p-0 px-1');
  });

  it('replaces a narrower class with a wider one', () => {
    expect(override('has-data-[icon=inline-end]:pr-2 py-1', 'p-0')).toBe('p-0');
  });

  it('keeps a class that styles another element or a pseudo-element', () => {
    const others = "[&_svg]:size-4 *:size-3 after:size-2 placeholder:text-sm [&>svg:not([class*='size-'])]:size-4";
    expect(override(others, 'size-8 text-lg')).toBe(`${others} size-8 text-lg`);
  });

  it('replaces a class for another element only by a class with the same variants', () => {
    expect(override('[&_svg]:size-4 hover:[&_svg]:size-5', '[&_svg]:size-6')).toBe('hover:[&_svg]:size-5 [&_svg]:size-6');
  });

  it('treats a variant that names the element itself as a state of it', () => {
    expect(override('[a]:hover:bg-muted [.border-t]:pt-2 [&:hover]:bg-muted', 'bg-transparent pt-0')).toBe('bg-transparent pt-0');
  });

  it('keeps a line height when the consumer sets a font size, and drops it for a font size with a line height', () => {
    expect(override('text-base leading-snug', 'text-5xl')).toBe('leading-snug text-5xl');
    expect(override('text-base leading-snug', 'text-5xl/none')).toBe('text-5xl/none');
    expect(override('text-base leading-snug', 'leading-none')).toBe('text-base leading-none');
  });

  it('keeps an important class of the component against a class that is not important', () => {
    expect(override('rounded-xl! data-open:p-2!', 'rounded-lg p-0')).toBe('rounded-xl! data-open:p-2! rounded-lg p-0');
    expect(override('rounded-xl!', 'rounded-lg!')).toBe('rounded-lg!');
  });

  it('keeps the same utility under a narrower state, which draws the same value', () => {
    expect(override('data-current:hover:bg-muted', 'hover:bg-muted')).toBe('data-current:hover:bg-muted hover:bg-muted');
    expect(override('flex', 'flex')).toBe('flex');
  });

  it('merges the classes of the consumer among themselves as cn does', () => {
    expect(override('p-4', ['px-2', 'px-1'])).toBe('p-4 px-1');
  });
});
