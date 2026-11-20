import { resolve, relative, isAbsolute } from 'node:path';
import { loadCatalog, root } from './content';
import { apiResponse } from './api';

const catalog = await loadCatalog();
const production = process.argv.includes('--production');
const publicDir = resolve(root, 'public');
const distDir = resolve(root, 'dist');
if (production && !await Bun.file(resolve(distDir, 'index.html')).exists()) throw new Error('Run bun run build before bun start.');
const frontend = production ? null : (await import('./index.html')).default;
const server = Bun.serve({
  hostname: process.env.HOST ?? '127.0.0.1',
  port: Number(process.env.PORT ?? 3000),
  development: production ? false : { hmr: true, console: true },
  routes: frontend ? { '/': frontend, '/games/*': frontend } : undefined,
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === '/api' || path.startsWith('/api/')) return apiResponse(req, catalog);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    const base = path.startsWith('/assets/') ? publicDir : distDir;
    let decoded: string; try { decoded = decodeURIComponent(path); } catch { return new Response('Invalid path', { status: 400 }); }
    const target = resolve(base, `.${decoded}`); const rel = relative(base, target);
    if (rel.startsWith('..') || isAbsolute(rel)) return new Response('Not found', { status: 404 });
    if ((production || path.startsWith('/assets/')) && await Bun.file(target).exists()) return new Response(req.method === 'HEAD' ? null : Bun.file(target), { headers: { 'Content-Type': Bun.file(target).type, 'X-Content-Type-Options': 'nosniff' } });
    if (production && (path === '/' || /^\/games\/[^/]+(?:\/raids\/[^/]+(?:\/encounters\/[^/]+)?)?\/?$/.test(path))) return new Response(Bun.file(resolve(distDir, 'index.html')));
    return new Response('Not found', { status: 404 });
  }
});
console.log(`RaidStrats running at ${server.url}`);
