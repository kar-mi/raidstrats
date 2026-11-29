import { resolve, relative, isAbsolute } from 'node:path';
import { loadCatalog } from './content/ContentLoader';
import { root } from './paths';
import { apiResponse } from './api';
import { parseRoute } from './lib/routes';

const catalog = await loadCatalog();
const production = process.argv.includes('--production');
const publicDir = resolve(root, 'public');
const distDir = resolve(root, 'dist');
if (production && !await Bun.file(resolve(distDir, 'index.html')).exists()) throw new Error('Run bun run build before bun start.');
const frontend = production ? null : (await import('./index.html')).default;

/** The single-page app shell. Unknown pages get it too, with a 404 status, so the app renders its not-found view. */
async function appShell(req: Request, status: number, origin: URL): Promise<Response> {
  // In development Bun bundles the HTML import on the fly, so fetch it from our own `/` route.
  const html = production ? Bun.file(resolve(distDir, 'index.html')) : await (await fetch(new URL('/', origin))).text();
  return new Response(req.method === 'HEAD' ? null : html, { status, headers: { 'Content-Type': 'text/html;charset=utf-8' } });
}

const server = Bun.serve({
  hostname: process.env.HOST ?? '127.0.0.1',
  port: Number(process.env.PORT ?? 3000),
  development: production ? false : { hmr: true, console: true },
  routes: frontend ? { '/': frontend } : undefined,
  async fetch(req, srv) {
    const path = new URL(req.url).pathname;
    if (path === '/api' || path.startsWith('/api/')) return apiResponse(req, catalog);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    // Pages declare their icons in index.html; this covers crawlers and tools that only try the conventional path.
    if (path === '/favicon.ico') return new Response(req.method === 'HEAD' ? null : Bun.file(resolve(publicDir, 'assets/favicon.svg')), { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' } });
    const base = path.startsWith('/assets/') ? publicDir : distDir;
    let decoded: string; try { decoded = decodeURIComponent(path); } catch { return new Response('Invalid path', { status: 400 }); }
    const target = resolve(base, `.${decoded}`); const rel = relative(base, target);
    if (rel.startsWith('..') || isAbsolute(rel)) return new Response('Not found', { status: 404 });
    if ((production || path.startsWith('/assets/')) && await Bun.file(target).exists()) return new Response(req.method === 'HEAD' ? null : Bun.file(target), { headers: { 'Content-Type': Bun.file(target).type, 'X-Content-Type-Options': 'nosniff' } });
    // Extension-less paths are pages: known guides get 200, anything else gets the app's 404 page.
    // Missing files (/robots.txt, /assets/x.png) keep a plain-text 404.
    if (!path.startsWith('/assets/') && !/\.[^/]*$/.test(path)) return appShell(req, parseRoute(path, catalog).valid ? 200 : 404, srv.url);
    return new Response('Not found', { status: 404 });
  }
});
console.log(`RaidStrats running at ${server.url}`);
