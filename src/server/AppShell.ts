import { resolve } from 'node:path';
import { body } from './http';

/** The single-page app's HTML. Unknown pages get it too, with a 404 status, so the app renders its not-found view. */
export class AppShell {
  constructor(private readonly distDir: string | null) {}

  async render(req: Request, status: number, origin: URL): Promise<Response> {
    return new Response(body(req, await this.html(origin)), { status, headers: { 'Content-Type': 'text/html;charset=utf-8' } });
  }

  private async html(origin: URL): Promise<BodyInit> {
    if (this.distDir) return Bun.file(resolve(this.distDir, 'index.html'));
    // In development Bun bundles the HTML import on the fly, so fetch it from our own `/` route.
    return (await fetch(new URL('/', origin))).text();
  }
}
