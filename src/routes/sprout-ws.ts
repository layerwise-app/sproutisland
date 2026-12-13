import { createFileRoute } from '@tanstack/react-router';
import { handle } from '~/game/edge.server';
function allowed(req: Request) {
  const origin = req.headers.get('origin');
  return !origin || new URL(req.url).origin === origin;
}
export const Route = createFileRoute('/sprout-ws')({
  server: {
    handlers: {
      GET: ({ request }) => {
        if (!allowed(request)) return new Response(null, { status: 403 });
        if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket')
          return new Response(null, { status: 426 });
        const [client, server] = Object.values(new WebSocketPair());
        server.accept();
        let pending = false;
        server.addEventListener('message', async (e) => {
          if (pending || typeof e.data !== 'string') {
            server.close(1008, 'Invalid request');
            return;
          }
          pending = true;
          const response = await handle(e.data);
          pending = false;
          if (server.readyState === 1) server.send(JSON.stringify(response));
        });
        return new Response(null, { status: 101, webSocket: client });
      },
      POST: async ({ request }) => {
        if (
          !allowed(request) ||
          request.headers.get('content-type') !== 'application/json'
        )
          return new Response(null, { status: 403 });
        return Response.json(await handle(await request.text()), {
          headers: { 'cache-control': 'no-store' }
        });
      }
    }
  }
});
