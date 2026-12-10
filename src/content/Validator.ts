export class ValidationError extends Error {
  constructor(readonly path: string, readonly reason: string) {
    super(`${path}: ${reason}`);
    this.name = 'ValidationError';
  }
}

export type Obj = Record<string, unknown>;
export type AssetCheck = (src: string) => boolean;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SHORT_ID = /^[a-z0-9]+$/;
const ASSET = /^\/assets\/[a-zA-Z0-9_./-]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** "a", "a or b", "a, b or c". */
const listWords = (words: readonly string[]) => words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} or ${words.at(-1)}`;

export class Validator {
  constructor(private readonly assetExists: AssetCheck = () => true) {}

  fail(path: string, message: string): never {
    throw new ValidationError(path, message);
  }

  object(value: unknown, path: string): Obj {
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) return value as Obj;
    return this.fail(path, 'expected an object');
  }

  text(value: unknown, path: string): string {
    if (typeof value === 'string' && value.trim()) return value;
    return this.fail(path, 'expected non-empty text');
  }

  optionalText(value: unknown, path: string): void {
    if (value !== undefined) this.text(value, path);
  }

  list(value: unknown, path: string, nonempty = false): unknown[] {
    if (Array.isArray(value) && (!nonempty || value.length > 0)) return value;
    return this.fail(path, nonempty ? 'expected a non-empty array' : 'expected an array');
  }

  optionalList(value: unknown, path: string): unknown[] {
    return value === undefined ? [] : this.list(value, path);
  }

  slug(value: unknown, path: string): string {
    const s = this.text(value, path);
    if (!SLUG.test(s)) this.fail(path, 'expected a lowercase URL slug');
    return s;
  }

  shortId(value: unknown, path: string): string {
    const s = this.text(value, path);
    if (!SHORT_ID.test(s)) this.fail(path, 'expected lowercase letters and digits');
    return s;
  }

  /** A list of objects whose `id` slugs are unique. */
  entries(value: unknown, path: string, nonempty = false): Obj[] {
    const seen = new Set<string>();
    return this.list(value, path, nonempty).map((item, i) => {
      const entry = this.object(item, `${path}[${i}]`);
      const id = this.slug(entry.id, `${path}[${i}].id`);
      if (seen.has(id)) this.fail(path, `duplicate id "${id}"`);
      seen.add(id);
      return entry;
    });
  }

  optionalEntries(value: unknown, path: string): Obj[] {
    return value === undefined ? [] : this.entries(value, path);
  }

  /** Tag ids that must come from `allowed`, with no repeats. */
  tags(value: unknown, path: string, allowed: Set<string>, scope: string): void {
    const seen = new Set<string>();
    this.optionalList(value, path).forEach((item, i) => {
      const tag = this.slug(item, `${path}[${i}]`);
      if (!allowed.has(tag)) this.fail(`${path}[${i}]`, `unknown tag "${tag}" for this ${scope}`);
      if (seen.has(tag)) this.fail(path, `duplicate tag "${tag}"`);
      seen.add(tag);
    });
  }

  httpsUrl(value: unknown, path: string): void {
    const s = this.text(value, path);
    let url: URL;
    try { url = new URL(s); } catch { return this.fail(path, 'expected an absolute HTTPS URL'); }
    if (url.protocol !== 'https:' || url.username || url.password) this.fail(path, 'expected an absolute HTTPS URL without credentials');
  }

  asset(value: unknown, path: string): void {
    const s = this.text(value, path);
    if (!ASSET.test(s) || s.split('/').some(part => part === '..' || part === '.')) this.fail(path, 'expected a local /assets/ path');
    if (!this.assetExists(s)) this.fail(path, `missing asset ${s}`);
  }

  number(value: unknown, path: string): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) this.fail(path, 'expected a number');
    return value as number;
  }

  positive(value: unknown, path: string): number {
    const n = this.number(value, path);
    if (n <= 0) this.fail(path, 'expected a positive number');
    return n;
  }

  optionalDuration(value: unknown, path: string): void {
    if (value !== undefined && this.number(value, path) < 0) this.fail(path, 'expected a non-negative number');
  }

  percent(value: unknown, path: string): number {
    const n = this.number(value, path);
    if (n < 0 || n > 100) this.fail(path, 'expected a percentage from 0 to 100');
    return n;
  }

  integer(value: unknown, path: string, min: number, max: number): number {
    if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) this.fail(path, `expected a whole number from ${min} to ${max}`);
    return value as number;
  }

  boolean(value: unknown, path: string): boolean {
    if (typeof value !== 'boolean') this.fail(path, 'expected true or false');
    return value as boolean;
  }

  optionalBoolean(value: unknown, path: string): void {
    if (value !== undefined) this.boolean(value, path);
  }

  /** One of `allowed`; the default message lists them, e.g. "expected red, blue or dark". */
  oneOf<T extends string>(value: unknown, allowed: readonly T[], path: string, message = `expected ${listWords(allowed)}`): T {
    if (!allowed.includes(value as T)) this.fail(path, message);
    return value as T;
  }

  date(value: unknown, path: string): string {
    const s = this.text(value, path);
    if (!DATE.test(s) || !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0, 10) !== s) this.fail(path, 'expected a valid YYYY-MM-DD date');
    return s;
  }

  diagrams(value: unknown, path: string): void {
    this.optionalList(value, path).forEach((item, i) => {
      const p = `${path}[${i}]`;
      const d = this.object(item, p);
      this.asset(d.src, `${p}.src`);
      this.text(d.alt, `${p}.alt`);
      this.text(d.caption, `${p}.caption`);
    });
  }
}
