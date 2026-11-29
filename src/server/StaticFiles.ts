import type { SafeDirectory } from '../fs/SafeDirectory';
import { body } from './http';

export class StaticFiles {
  constructor(private readonly dir: SafeDirectory) {}

  contains(path: string): boolean {
    return this.dir.resolve(path) !== null;
  }

  /** The file at a decoded URL path, or null when it is outside the directory or missing. */
  async serve(req: Request, path: string): Promise<Response | null> {
    const target = this.dir.resolve(path);
    if (!target) return null;
    const file = Bun.file(target);
    if (!await file.exists()) return null;
    return new Response(body(req, file), { headers: { 'Content-Type': file.type, 'X-Content-Type-Options': 'nosniff' } });
  }
}
