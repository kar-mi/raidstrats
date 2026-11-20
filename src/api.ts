import type { Catalog } from './types';
export function apiResponse(request: Request, catalog: Catalog): Response {
  const error = (status: number, code: string, message: string) => Response.json({ error: { code, message } }, { status });
  if (request.method !== 'GET') return new Response(JSON.stringify({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Only GET is supported.' } }), { status: 405, headers: { 'Content-Type': 'application/json', Allow: 'GET' } });
  const path = new URL(request.url).pathname;
  if (path === '/api/health') return Response.json({ status: 'ok' });
  if (path === '/api/library') return Response.json(catalog);
  const match = path.match(/^\/api\/games\/([^/]+)\/raids\/([^/]+)(?:\/encounters\/([^/]+))?$/);
  if (match) {
    const raid = catalog.raids.find(r => r.gameId === match[1] && r.id === match[2]);
    if (raid && !match[3]) return Response.json(raid);
    const encounter = raid?.encounters.find(e => e.id === match[3]);
    if (encounter) return Response.json(encounter);
  }
  return error(404, 'NOT_FOUND', 'The requested resource was not found.');
}
