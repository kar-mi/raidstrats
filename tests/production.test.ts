import { expect, test } from 'bun:test';
import { root } from '../src/content';

test('production pages load scripts and styles from every route depth', async () => {
  const build = Bun.spawn([process.execPath, 'scripts/build.ts'], { cwd: root, stdout: 'ignore', stderr: 'inherit' });
  expect(await build.exited).toBe(0);
  const server = Bun.spawn([process.execPath, 'src/server.ts', '--production'], {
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
    for (const path of ['/', '/games/aion-2', '/games/aion-2/', '/games/aion-2/raids/glass-citadel', '/games/aion-2/raids/glass-citadel/encounters/threshold-keeper?strategy=compact']) {
      const pageUrl = `${origin}${path}`;
      const page = await fetch(pageUrl);
      expect(page.status).toBe(200);
      const html = await page.text();
      const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(m => m[1]);
      expect(assets.length).toBeGreaterThanOrEqual(2);
      for (const asset of assets) {
        const response = await fetch(new URL(asset, pageUrl));
        expect(response.status).toBe(200);
        expect(response.headers.get('Content-Type')).toContain(asset.endsWith('.css') ? 'text/css' : 'javascript');
      }
    }
  } finally {
    clearTimeout(timeout);
    server.kill();
    await server.exited;
  }
}, 30000);
