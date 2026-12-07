import { resolve } from 'node:path';
import type { CatalogIndex } from '../lib/CatalogIndex';
import { DEV_APP_PATH, gamePath, HOME_GAME_ID, parseRoute } from '../lib/routes';
import { SafeDirectory } from '../fs';
import { ApiRouter } from './ApiRouter';

export interface SiteOptions { index: CatalogIndex; publicDir: string; distDir: string; production: boolean }

const text = (status: number, message: string, headers?: HeadersInit) => new Response(message, { status, headers });

/** HEAD responses keep their headers but drop the body. */
const body = <T extends BodyInit>(req: Request, content: T): T | null => (req.method === 'HEAD' ? null : content);

/** Sends each request to the API, a static file (`public/assets/` or the production build), or the app's HTML. */
export class Site {
  private readonly api: ApiRouter;
  private readonly assets: SafeDirectory;
  private readonly build: SafeDirectory;
  private readonly favicon: string;

  constructor(private readonly options: SiteOptions) {
    this.api = new ApiRouter(options.index);
    this.assets = new SafeDirectory(options.publicDir);
    this.build = new SafeDirectory(options.distDir);
    this.favicon = resolve(options.publicDir, 'assets/favicon.svg');
  }

  async handle(req: Request, origin: URL): Promise<Response> {
    const path = new URL(req.url).pathname;
    if (ApiRouter.handles(path)) return this.api.handle(req);
    if (req.method !== 'GET' && req.method !== 'HEAD') return text(405, 'Method not allowed', { Allow: 'GET, HEAD' });
    // The game list is closed for now: the root and /games send visitors to the home game. 302 so browsers don't cache it.
    if (/^\/(games\/?)?$/.test(path)) return new Response(null, { status: 302, headers: { Location: gamePath(HOME_GAME_ID) } });
    // Pages declare their icons in index.html; this covers crawlers and tools that only try the conventional path.
    if (path === '/favicon.ico') return new Response(body(req, Bun.file(this.favicon)), { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' } });

    let decoded: string;
    try { decoded = decodeURIComponent(path); } catch { return text(400, 'Invalid path'); }

    const isAsset = path.startsWith('/assets/');
    const target = (isAsset ? this.assets : this.build).resolve(decoded);
    if (!target) return text(404, 'Not found');
    // In development the build directory is empty; Bun serves the bundled app itself.
    const file = isAsset || this.options.production ? await this.file(req, target) : null;
    if (file) return file;
    if (!isAsset && Site.isPage(path)) return this.page(req, parseRoute(path, this.options.index).valid ? 200 : 404, origin);
    return text(404, 'Not found');
  }

  private async file(req: Request, target: string): Promise<Response | null> {
    const file = Bun.file(target);
    if (!await file.exists()) return null;
    return new Response(body(req, file), { headers: { 'Content-Type': file.type, 'X-Content-Type-Options': 'nosniff' } });
  }

  /** The single-page app's HTML. Unknown pages get it too, with a 404 status, so the app renders its not-found view. */
  private async page(req: Request, status: number, origin: URL): Promise<Response> {
    const html = this.options.production
      ? Bun.file(resolve(this.options.distDir, 'index.html'))
      // In development Bun bundles the HTML import on the fly, so fetch it from our own dev route.
      : await (await fetch(new URL(DEV_APP_PATH, origin))).text();
    return new Response(body(req, html), { status, headers: { 'Content-Type': 'text/html;charset=utf-8' } });
  }

  /** Extension-less paths are pages; missing files like /robots.txt keep a plain-text 404. */
  private static isPage(path: string): boolean {
    return !/\.[^/]*$/.test(path);
  }
}
