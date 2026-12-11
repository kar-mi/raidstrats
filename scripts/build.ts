/** Builds a fully static site into dist/, ready to upload to any static host. Run: bun run build */
import { cpSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { SveltePlugin } from 'bun-plugin-svelte';
import { loadCatalog } from '../src/content/ContentLoader';
import { publishedOnly } from '../src/lib/CatalogIndex';
import { LIBRARY_PATH } from '../src/lib/routes';
import { distDir, publicDir, root } from '../src/paths';

// Validates every raid, drafts included, but only ships the published ones.
const catalog = publishedOnly(await loadCatalog());

rmSync(distDir, { recursive: true, force: true });
const result = await Bun.build({ entrypoints: [resolve(root, 'src/index.html')], outdir: distDir, publicPath: '/', minify: true, sourcemap: 'external', target: 'browser', plugins: [SveltePlugin()] });
if (!result.success) { console.error(result.logs); process.exit(1); }

cpSync(publicDir, distDir, { recursive: true });
await Bun.write(resolve(distDir, `.${LIBRARY_PATH}`), JSON.stringify(catalog));

console.log(`Built ${result.outputs.length} frontend assets and ${catalog.raids.length} published raids into dist/. Preview with bun run preview.`);
