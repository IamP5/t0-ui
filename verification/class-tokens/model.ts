// The shapes verification/class-tokens/allow/<name>.ts is written in. The check needs no file for
// a component: it reads every class token from the sources. A file exists only to excuse something
// the check reports, with the reason, or to record a break the check must catch.

/** A token that compiles to nothing and is meant to: a hook for a parent selector, a JS handle. */
export interface Allow {
  /** Path from the repo root. */
  readonly file: string;
  readonly token: string;
  readonly why: string;
}

/** A string outside every place the check reads that happens to read as a list of classes. */
export interface NotClasses {
  readonly file: string;
  /** The whole string. */
  readonly text: string;
  readonly why: string;
}

/** An expression in a class position that the check cannot follow. */
export interface Unfollowed {
  readonly file: string;
  /** The expression text the check printed. */
  readonly text: string;
  readonly why: string;
}

/**
 * One break of the real source that the check must catch. `check.ts --prove` replaces `find` with
 * `replace` in a copy of `file` held in memory and fails unless the copy has a dead token, or a
 * problem, that the file on disk does not have. Nothing on disk changes.
 */
export interface Mutation {
  readonly name: string;
  /** Path from the repo root. */
  readonly file: string;
  /** Text that occurs exactly once in `file`. */
  readonly find: string;
  readonly replace: string;
}

/** What allow/<name>.ts may export. Every export is optional. */
export interface AllowFile {
  readonly name: string;
  readonly allow: readonly Allow[];
  readonly notClasses: readonly NotClasses[];
  readonly unfollowed: readonly Unfollowed[];
  readonly mutations: readonly Mutation[];
}
