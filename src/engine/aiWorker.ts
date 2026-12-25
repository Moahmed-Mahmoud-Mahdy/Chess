import { computeBestMove, type AIRequest } from './chessAI';

self.onmessage = (event: MessageEvent<{ id: number; req: AIRequest }>) => {
  const { id, req } = event.data;
  try {
    const move = computeBestMove(req);
    self.postMessage({ id, move });
  } catch {
    self.postMessage({ id, move: null });
  }
};
