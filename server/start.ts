import { createServer } from 'node:http';
import { attach } from './rooms.ts';
const server = createServer((_, res) => {
  res.writeHead(404);
  res.end();
});
attach(server);
server.listen(
  Number(process.env.GAME_PORT || 8789),
  process.env.GAME_HOST || '127.0.0.1'
);
