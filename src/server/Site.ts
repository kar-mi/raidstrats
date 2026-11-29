import { resolve } from 'node:path';
import type { CatalogIndex } from '../lib/CatalogIndex';
import { parseRoute } from '../lib/routes';
import { SafeDirectory } from '../fs/SafeDirectory';
import { ApiRouter } from './ApiRouter';
import { AppShell } from './AppShell';
import { StaticFiles } from './StaticFiles';
import { body, text } from './http';

export interface SiteOptions { index: CatalogIndex; publicDir: string; distDir: string; production: boolean }

export class Site {
  private readonly api: ApiRouter;
  private readonly assets: StaticFiles;
  private readonly build: StaticFiles;
  private readonly shell: AppShell;
  private readonly favicon: string;

  constructor(private readonly options: SiteOptions) {
    this.api = new ApiRouter(options.index);
    this.assets = new StaticFiles(new SafeDirectory(options.publicDir));
    this.build = new StaticFiles(new SafeDirectory(options.distDir));
    this.shell = new AppShell(options.production ? options.distDir : null);
    this.favicon = resolve(options.publicDir, 'assets/favicon.svg');
  }

  async handle(req: Request, origin: URL): Promise<Response> {
    const path = new URL(req.url).pathname;
    if (ApiRouter.handles(path)) return this.api.handle(req);
    if (req.method !== 'GET' && req.method !== 'HEAD') return text(405, 'Method not allowed', { Allow: 'GET, HEAD' });
    // Pages declare their icons in index.html; this covers crawlers and tools that only try the conventional path.
    if (path === '/favicon.ico') return new Response(body(req, Bun.file(this.favicon)), { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' } });

    let decoded: string;
    try { decoded = decodeURIComponent(path); } catch { return text(400, 'Invalid path'); }

    const isAsset = path.startsWith('/assets/');
    const files = isAsset ? this.assets : this.build;
    if (!files.contains(decoded)) return text(404, 'Not found');
    const file = isAsset || this.options.production ? await files.serve(req, decoded) : null;
    if (file) return file;
    if (!isAsset && Site.isPage(path)) return this.shell.render(req, parseRoute(path, this.options.index).valid ? 200 : 404, origin);
    return text(404, 'Not found');
  }

  /** Extension-less paths are pages; missing files like /robots.txt keep a plain-text 404. */
  private static isPage(path: string): boolean {
    return !/\.[^/]*$/.test(path);
  }
}
