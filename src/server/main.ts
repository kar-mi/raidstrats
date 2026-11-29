import { resolve } from 'node:path';
import { loadCatalog } from '../content/ContentLoader';
import { CatalogIndex } from '../lib/CatalogIndex';
import { distDir, publicDir } from '../paths';
import { Site } from './Site';

const production = process.argv.includes('--production');
if (production && !await Bun.file(resolve(distDir, 'index.html')).exists()) throw new Error('Run bun run build before bun start.');

const site = new Site({ index: new CatalogIndex(await loadCatalog()), publicDir, distDir, production });
const frontend = production ? null : (await import('../index.html')).default;

const server = Bun.serve({
  hostname: process.env.HOST ?? '127.0.0.1',
  port: Number(process.env.PORT ?? 3000),
  development: production ? false : { hmr: true, console: true },
  routes: frontend ? { '/': frontend } : undefined,
  fetch: (req, srv) => site.handle(req, srv.url),
});
console.log(`RaidStrats running at ${server.url}`);
