export function body<T extends BodyInit>(req: Request, content: T): T | null {
  return req.method === 'HEAD' ? null : content;
}

export const text = (status: number, message: string, headers?: HeadersInit) => new Response(message, { status, headers });
