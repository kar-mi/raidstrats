/**
 * Local server. `bun run dev` serves the app with hot reload and the live catalog, drafts included.
 * `bun run preview` (--dist) serves the static build in dist/ the way a static host would.
 */
import { resolve } from 'node:path';
import { loadCatalog } from '../content/ContentLoader';
import { SafeDirectory } from '../fs';
import { LIBRARY_PATH } from '../lib/routes';
import { distDir, publicDir } from '../paths';

const preview = process.argv.includes('--dist');
const notFound = () => new Response('Not found', { status: 404 });
/** Extension-less paths are app pages; anything else is a file. */
const isPage = (path: string) => !/\.[^/]*$/.test(path);

/** Serves files from `dir`, refusing paths that escape it. Pages fall back to `fallback`, if given. */
function staticFiles(dir: SafeDirectory, fallback?: string) {
  return async (req: Request): Promise<Response> => {
    let path: string;
    try { path = decodeURIComponent(new URL(req.url).pathname); } catch { return new Response('Invalid path', { status: 400 }); }
    const full = path.endsWith('/') ? null : dir.resolve(path);
    if (full && await Bun.file(full).exists()) return new Response(Bun.file(full), { headers: { 'X-Content-Type-Options': 'nosniff' } });
    return fallback && isPage(path) ? new Response(Bun.file(fallback)) : notFound();
  };
}

const server = preview ? await previewServer() : await devServer();
console.log(`RaidStrats ${preview ? 'preview' : 'dev'} running at ${server.url}`);

async function devServer() {
  const catalog = await loadCatalog();
  const app = (await import('../index.html')).default;
  return Bun.serve({
    hostname: process.env.HOST ?? '127.0.0.1',
    port: Number(process.env.PORT ?? 3000),
    development: { hmr: true, console: true },
    routes: {
      [LIBRARY_PATH]: Response.json(catalog),
      '/assets/*': staticFiles(new SafeDirectory(publicDir)),
      '/*': app,
    },
  });
}

async function previewServer() {
  const index = resolve(distDir, 'index.html');
  if (!await Bun.file(index).exists()) throw new Error('Run bun run build before bun run preview.');
  return Bun.serve({
    hostname: process.env.HOST ?? '127.0.0.1',
    port: Number(process.env.PORT ?? 3000),
    development: false,
    fetch: staticFiles(new SafeDirectory(distDir), index),
  });
}
