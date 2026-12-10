import { expect, test } from 'bun:test';
import { resolve } from 'node:path';
import type { Catalog } from '../src/types';
import { distDir, root } from '../src/paths';

test('the static build serves the app, assets, and published catalog from every route depth', async () => {
  const build = Bun.spawn([process.execPath, 'scripts/build.ts'], { cwd: root, stdout: 'ignore', stderr: 'inherit' });
  expect(await build.exited).toBe(0);

  const library = await Bun.file(resolve(distDir, 'library.json')).json() as Catalog;
  expect(library.raids.length).toBeGreaterThan(0);
  expect(library.raids.every(r => r.status === 'published')).toBe(true);
  expect(await Bun.file(resolve(distDir, '_redirects')).text()).toContain('/ /games/aion-2 302');

  const server = Bun.spawn([process.execPath, 'src/server/main.ts', '--dist'], {
    cwd: root, env: { ...process.env, HOST: '127.0.0.1', PORT: '0' }, stdout: 'pipe', stderr: 'inherit',
  });
  const timeout = setTimeout(() => server.kill(), 15000);
  try {
    const reader = server.stdout.getReader();
    let output = '';
    while (!output.includes('http://')) {
      const chunk = await reader.read();
      if (chunk.done) throw new Error('Server exited before it was ready.');
      output += new TextDecoder().decode(chunk.value);
    }
    const origin = output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    expect(origin).toBeDefined();
    // Every page, known or not, gets the app's HTML; the app renders its own not-found view.
    const pages = ['/games/aion-2', '/games/aion-2/', '/games/aion-2/raids/ludra', '/games/aion-2/raids/ludra/encounters/rahu?strategy=standard', '/games/aion-2/raids/nope', '/games/aion-2/extra/deep/path'];
    for (const path of pages) {
      const pageUrl = `${origin}${path}`;
      const page = await fetch(pageUrl);
      expect({ path, status: page.status }).toEqual({ path, status: 200 });
      expect(page.headers.get('Content-Type')).toContain('text/html');
      const html = await page.text();
      const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(m => m[1]);
      expect(assets.length).toBeGreaterThanOrEqual(2);
      for (const asset of assets) {
        expect(asset.startsWith('/')).toBe(true);
        const response = await fetch(new URL(asset, pageUrl));
        expect(response.status).toBe(200);
        expect(response.headers.get('Content-Type')).toContain(asset.endsWith('.css') ? 'text/css' : 'javascript');
      }
    }
    const home = await (await fetch(`${origin}/games/aion-2`)).text();
    const icons = [...home.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)].map(m => m[1]);
    expect(icons.length).toBe(2);
    for (const icon of icons) {
      const response = await fetch(new URL(icon, origin));
      expect({ icon, status: response.status }).toEqual({ icon, status: 200 });
      expect(response.headers.get('Content-Type')).toMatch(/^image\/(svg\+xml|png)/);
    }
    const catalog = await fetch(`${origin}/library.json`);
    expect(catalog.headers.get('Content-Type')).toContain('application/json');
    expect(((await catalog.json()) as Catalog).raids.length).toBe(library.raids.length);
    for (const path of ['/missing.png', '/assets/missing.svg', '/assets/../package.json']) {
      const response = await fetch(`${origin}${path}`);
      expect({ path, status: response.status }).toEqual({ path, status: 404 });
      expect(response.headers.get('Content-Type') ?? '').not.toContain('text/html');
    }
  } finally {
    clearTimeout(timeout);
    server.kill();
    await server.exited;
  }
}, 30000);
