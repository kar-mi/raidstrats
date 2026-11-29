import { existsSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';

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

/** Files under `cwd` matching a glob, as sorted forward-slash paths. */
export function listFiles(cwd: string, pattern: string): string[] {
  return [...new Bun.Glob(pattern).scanSync({ cwd })].map(f => f.split(sep).join('/')).sort();
}

/** Parsed JSON, with read and parse errors prefixed by `label`. */
export async function readJson(path: string, label: string): Promise<unknown> {
  try { return await Bun.file(path).json(); }
  catch (e) { throw new Error(`${label}: ${e instanceof Error ? e.message : e}`); }
}
