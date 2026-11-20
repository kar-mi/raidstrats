import { loadCatalog, root } from '../src/content';
import { resolve } from 'node:path';
await loadCatalog();
const result = await Bun.build({ entrypoints: [resolve(root, 'src/index.html')], outdir: resolve(root, 'dist'), publicPath: '/', minify: true, sourcemap: 'external', target: 'browser', define: { 'process.env.NODE_ENV': JSON.stringify('production') } });
if (!result.success) { console.error(result.logs); process.exit(1); }
console.log(`Built ${result.outputs.length} frontend assets. Run bun start to serve the app and API.`);
