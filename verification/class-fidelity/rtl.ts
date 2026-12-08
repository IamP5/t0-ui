// What `shadcn add` writes for one class token in a project with `rtl: true`. This is
// `applyRtlMapping` of shadcn's packages/registry/src/transformers/transform-rtl.ts, one token at a
// time, with no file access. rtl.test.ts holds it to shadcn's own function for every token of
// shadcn-classes.json and of projects/registry/src/ui.

/** Physical to logical, first match wins: negative before positive, corner before side, with a value before without. */
const LOGICAL: readonly (readonly [string, string])[] = [
  ['-ml-', '-ms-'],
  ['-mr-', '-me-'],
  ['ml-', 'ms-'],
  ['mr-', 'me-'],
  ['pl-', 'ps-'],
  ['pr-', 'pe-'],
  ['-left-', '-start-'],
  ['-right-', '-end-'],
  ['left-', 'start-'],
  ['right-', 'end-'],
  ['inset-l-', 'inset-inline-start-'],
  ['inset-r-', 'inset-inline-end-'],
  ['rounded-tl-', 'rounded-ss-'],
  ['rounded-tr-', 'rounded-se-'],
  ['rounded-bl-', 'rounded-es-'],
  ['rounded-br-', 'rounded-ee-'],
  ['rounded-l-', 'rounded-s-'],
  ['rounded-r-', 'rounded-e-'],
  ['border-l-', 'border-s-'],
  ['border-r-', 'border-e-'],
  ['border-l', 'border-s'],
  ['border-r', 'border-e'],
  ['text-left', 'text-start'],
  ['text-right', 'text-end'],
  ['scroll-ml-', 'scroll-ms-'],
  ['scroll-mr-', 'scroll-me-'],
  ['scroll-pl-', 'scroll-ps-'],
  ['scroll-pr-', 'scroll-pe-'],
  ['float-left', 'float-start'],
  ['float-right', 'float-end'],
  ['clear-left', 'clear-start'],
  ['clear-right', 'clear-end'],
  ['origin-top-left', 'origin-top-start'],
  ['origin-top-right', 'origin-top-end'],
  ['origin-bottom-left', 'origin-bottom-start'],
  ['origin-bottom-right', 'origin-bottom-end'],
  ['origin-left', 'origin-start'],
  ['origin-right', 'origin-end'],
];

/** The token stays and an `rtl:` token with the other sign joins it. */
const TRANSLATE_X: readonly (readonly [string, string])[] = [
  ['-translate-x-', 'translate-x-'],
  ['translate-x-', '-translate-x-'],
];

/** The token stays and `rtl:<name>-reverse` joins it. */
const REVERSE: readonly (readonly [string, string])[] = [
  ['space-x-', 'space-x-reverse'],
  ['divide-x-', 'divide-x-reverse'],
];

/** The token stays and an `rtl:` token with the other value joins it. */
const SWAP: readonly (readonly [string, string])[] = [
  ['cursor-w-resize', 'cursor-e-resize'],
  ['cursor-e-resize', 'cursor-w-resize'],
];

/** Under a logical side variant, a slide takes the logical name: variant, physical, logical. */
const SIDE_SLIDE: readonly (readonly [string, string, string])[] = [
  ['data-[side=inline-start]', 'slide-in-from-right', 'slide-in-from-end'],
  ['data-[side=inline-start]', 'slide-out-to-right', 'slide-out-to-end'],
  ['data-[side=inline-end]', 'slide-in-from-left', 'slide-in-from-start'],
  ['data-[side=inline-end]', 'slide-out-to-left', 'slide-out-to-start'],
];

/** Under `data-[side=left]` or `data-[side=right]` a position keeps its physical side. */
const POSITION = ['-left-', '-right-', 'left-', 'right-'];

/** shadcn's marker on an icon that points along the reading direction. */
export const FLIP_MARKER = 'cn-rtl-flip';
export const FLIP = 'rtl:rotate-180';

/** `[variant, name, modifier]` of a token, split at the last `:` outside brackets and the last `/` after it. */
function split(token: string): [string | null, string, string | null] {
  if (!token.includes('/') && !token.includes(':')) return [null, token, null];
  let colon = -1;
  let depth = 0;
  for (let i = token.length - 1; i >= 0; i--) {
    const char = token[i];
    if (char === ']') depth++;
    else if (char === '[') depth--;
    else if (char === ':' && depth === 0) {
      colon = i;
      break;
    }
  }
  const variant = colon === -1 ? null : token.slice(0, colon);
  const rest = colon === -1 ? token : token.slice(colon + 1);
  const slash = rest.lastIndexOf('/');
  return slash === -1 ? [variant, rest, null] : [variant, rest.slice(0, slash), rest.slice(slash + 1)];
}

/** The tokens shadcn writes for `token` under `rtl: true`: the token itself when it has no direction. */
export function rtlTokens(token: string): string[] {
  if (token.startsWith('rtl:') || token.startsWith('ltr:')) return [token];
  if (token === FLIP_MARKER) return [FLIP];
  const [variant, value, modifier] = split(token);
  if (!value) return [token];
  const under = (name: string) => (variant ? `rtl:${variant}:${name}` : `rtl:${name}`);
  const whole = (name: string) => `${variant ? `${variant}:` : ''}${name}${modifier ? `/${modifier}` : ''}`;

  for (const [physical, other] of TRANSLATE_X) {
    if (value.startsWith(physical)) return [token, `${under(value.replace(physical, other))}${modifier ? `/${modifier}` : ''}`];
  }
  for (const [prefix, reverse] of REVERSE) if (value.startsWith(prefix)) return [token, under(reverse)];
  for (const [physical, other] of SWAP) if (value === physical) return [token, under(other)];
  for (const [side, physical, logical] of SIDE_SLIDE) {
    if (variant?.includes(side) && value.startsWith(physical)) return [whole(value.replace(physical, logical))];
  }

  const physicalSide = variant?.includes('data-[side=left]') || variant?.includes('data-[side=right]');
  for (const [physical, logical] of LOGICAL) {
    if (physicalSide && POSITION.some((prefix) => physical.startsWith(prefix))) continue;
    if (!value.startsWith(physical)) continue;
    // `border-l` must be the whole name, or `border-ring` would match `border-r`.
    if (!physical.endsWith('-') && value !== physical) continue;
    return [whole(value.replace(physical, logical))];
  }
  return [whole(value)];
}

/** True when shadcn writes something else for `token` under `rtl: true`. */
export const turns = (token: string) => {
  const written = rtlTokens(token);
  return written.length !== 1 || written[0] !== token;
};

/** The physical token shadcn's source writes where `shadcn add` writes `token`, `undefined` when `token` is not such a rewrite. */
export function physicalOf(token: string): string | undefined {
  const [variant, value, modifier] = split(token);
  for (const [physical, logical] of LOGICAL) {
    if (!value.startsWith(logical)) continue;
    const back = `${variant ? `${variant}:` : ''}${value.replace(logical, physical)}${modifier ? `/${modifier}` : ''}`;
    const written = rtlTokens(back);
    if (back !== token && written.length === 1 && written[0] === token) return back;
  }
  return undefined;
}
