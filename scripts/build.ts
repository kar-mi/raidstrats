import { loadCatalog } from '../src/content/ContentLoader';
import { root } from '../src/paths';
import { resolve } from 'node:path';
import { SveltePlugin } from 'bun-plugin-svelte';
await loadCatalog();
const result = await Bun.build({ entrypoints: [resolve(root, 'src/index.html')], outdir: resolve(root, 'dist'), publicPath: '/', minify: true, sourcemap: 'external', target: 'browser', plugins: [SveltePlugin()] });
if (!result.success) { console.error(result.logs); process.exit(1); }
console.log(`Built ${result.outputs.length} frontend assets. Run bun start to serve the app and API.`);
