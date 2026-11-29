import type { ApiError } from '../types';
import type { CatalogIndex } from '../lib/CatalogIndex';

const RESOURCE = /^\/api\/games\/([^/]+)\/raids\/([^/]+)(?:\/encounters\/([^/]+))?$/;

export class ApiRouter {
  constructor(private readonly index: CatalogIndex) {}

  static handles(path: string): boolean {
    return path === '/api' || path.startsWith('/api/');
  }

  handle(request: Request): Response {
    if (request.method !== 'GET') return this.error(405, 'METHOD_NOT_ALLOWED', 'Only GET is supported.', { Allow: 'GET' });
    const path = new URL(request.url).pathname;
    if (path === '/api/health') return Response.json({ status: 'ok' });
    if (path === '/api/library') return Response.json(this.index.catalog);
    return this.resource(path) ?? this.error(404, 'NOT_FOUND', 'The requested resource was not found.');
  }

  private resource(path: string): Response | undefined {
    const match = path.match(RESOURCE);
    if (!match) return;
    const [, gameId, raidId, encounterId] = match;
    const raid = this.index.raid(gameId, raidId);
    const found = encounterId ? this.index.encounter(raid, encounterId) : raid;
    return found && Response.json(found);
  }

  private error(status: number, code: string, message: string, headers?: HeadersInit): Response {
    return Response.json({ error: { code, message } } satisfies ApiError, { status, headers });
  }
}
