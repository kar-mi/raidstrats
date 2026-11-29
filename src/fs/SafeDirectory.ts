import { existsSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';

/** Resolves URL-style paths inside a directory, refusing anything that escapes it. */
export class SafeDirectory {
  constructor(readonly dir: string) {}

  resolve(path: string): string | null {
    const full = resolve(this.dir, `.${path}`);
    const rel = relative(this.dir, full);
    return rel.startsWith('..') || isAbsolute(rel) ? null : full;
  }

  exists(path: string): boolean {
    const full = this.resolve(path);
    return full !== null && existsSync(full);
  }
}
