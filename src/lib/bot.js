const VALUE = { p: 1, n: 3, b: 3.2, r: 5, q: 9, k: 0 };
const CENTRE = ["d4", "d5", "e4", "e5", "c4", "c5", "f4", "f5"];

/**
 * A deliberately shallow opponent: one ply, greedy on material, with a little
 * noise so it does not repeat itself. It exists to prove the session works.
 */
export function chooseBotMove(game) {
  const moves = game.moves({ verbose: true });
  if (!moves.length) return null;

  let bestScore = -Infinity;
  let best = [];

  for (const move of moves) {
    let score = Math.random() * 0.8;
    if (move.captured) score += VALUE[move.captured] * 1.5;
    if (move.promotion) score += 8;
    if (CENTRE.includes(move.to)) score += 0.3;
    if (move.san.includes("+")) score += 0.5;
    if (move.san.includes("#")) score += 100;

    if (score > bestScore + 1e-9) {
      bestScore = score;
      best = [move];
    } else if (Math.abs(score - bestScore) < 1e-9) {
      best.push(move);
    }
  }

  return best[Math.floor(Math.random() * best.length)];
}