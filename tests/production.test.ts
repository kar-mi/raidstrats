import { expect, test } from 'bun:test';
import { root } from '../src/paths';

test('production pages load scripts and styles from every route depth', async () => {
  const build = Bun.spawn([process.execPath, 'scripts/build.ts'], { cwd: root, stdout: 'ignore', stderr: 'inherit' });
  expect(await build.exited).toBe(0);
  const server = Bun.spawn([process.execPath, 'src/server/main.ts', '--production'], {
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
    const pages: [string, number][] = [
      ['/games/aion-2', 200], ['/games/aion-2/', 200], ['/games/aion-2/raids/ludra', 200], ['/games/aion-2/raids/ludra/encounters/rahu?strategy=standard', 200],
      // Unknown pages still serve the app (which renders its 404 page) but with a real 404 status.
      ['/nope', 404], ['/games/nope', 404], ['/games/aion-2/raids/nope', 404], ['/games/aion-2/raids/ludra/encounters/nope', 404], ['/games/aion-2/raids/krao-cave', 404], ['/games/aion-2/extra/deep/path', 404],
    ];
    for (const [path, status] of pages) {
      const pageUrl = `${origin}${path}`;
      const page = await fetch(pageUrl);
      expect({ path, status: page.status }).toEqual({ path, status });
      expect(page.headers.get('Content-Type')).toContain('text/html');
      const html = await page.text();
      const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(m => m[1]);
      expect(assets.length).toBeGreaterThanOrEqual(2);
      for (const asset of assets) {
        const response = await fetch(new URL(asset, pageUrl));
        expect(response.status).toBe(200);
        expect(response.headers.get('Content-Type')).toContain(asset.endsWith('.css') ? 'text/css' : 'javascript');
      }
    }
    // The game list is closed: the root and /games redirect to the home game.
    for (const path of ['/', '/games', '/games/']) {
      const response = await fetch(`${origin}${path}`, { redirect: 'manual' });
      expect({ path, status: response.status, location: response.headers.get('Location') }).toEqual({ path, status: 302, location: '/games/aion-2' });
    }
    const home = await (await fetch(`${origin}/games/aion-2`)).text();
    const icons = [...home.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)].map(m => m[1]);
    expect(icons.length).toBe(2);
    for (const icon of [...icons, '/favicon.ico']) {
      const response = await fetch(new URL(icon, origin));
      expect({ icon, status: response.status }).toEqual({ icon, status: 200 });
      expect(response.headers.get('Content-Type')).toMatch(/^image\/(svg\+xml|png)/);
    }
    for (const path of ['/missing.png', '/assets/missing.svg']) {
      const response = await fetch(`${origin}${path}`);
      expect({ path, status: response.status }).toEqual({ path, status: 404 });
      expect(response.headers.get('Content-Type') ?? '').not.toContain('text/html');
    }
    const api = await fetch(`${origin}/api/nope`);
    expect(api.status).toBe(404);
    expect((await api.json()).error.code).toBe('NOT_FOUND');
  } finally {
    clearTimeout(timeout);
    server.kill();
    await server.exited;
  }
}, 30000);
