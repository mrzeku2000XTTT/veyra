import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { SCOPE, resolveSession } from "@/lib/veyra.server";

const view = (g) => ({
  id: g.id,
  fen: g.fen,
  pgn: g.pgn ?? "",
  movesCount: g.moves_count ?? 0,
  playerColor: g.player_color,
  status: g.status ?? "active",
  createdAt: g.created_date,
  endedAt: g.ended_at ?? null,
});

export const startGame = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().min(8).max(200), playerColor: z.enum(["white", "black"]) }))
  .handler(async ({ data, context }) => {
    const resolved = await resolveSession(context.getBase44(), data.token);
    if (!resolved.ok) return { ok: false, error: resolved.error };

    const { db, session } = resolved;
    if (session.scope !== SCOPE) return { ok: false, error: "This session has no chess scope." };

    const game = await db.entities.ChessGame.create({
      session_id: session.id,
      address: session.address,
      fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      pgn: "",
      moves_count: 0,
      player_color: data.playerColor,
      status: "active",
    });

    return { ok: true, game: view(game) };
  });

export const saveGame = createServerFn({ method: "POST" })
  .validator(
    z.object({
      token: z.string().min(8).max(200),
      gameId: z.string().min(4).max(80),
      fen: z.string().min(4).max(200),
      pgn: z.string().max(20000).optional(),
      movesCount: z.number().int().min(0).max(2000).optional(),
      status: z.enum(["active", "won", "lost", "drawn", "abandoned"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const resolved = await resolveSession(context.getBase44(), data.token);
    if (!resolved.ok) return { ok: false, error: resolved.error };

    const { db, session } = resolved;
    const found = await db.entities.ChessGame.filter({ id: data.gameId, session_id: session.id });
    const game = Array.isArray(found) ? found[0] : found?.items?.[0];
    if (!game) return { ok: false, error: "That game does not belong to this session." };

    const patch = {
      fen: data.fen,
      pgn: data.pgn ?? "",
      moves_count: data.movesCount ?? 0,
      status: data.status,
    };
    if (data.status !== "active") patch.ended_at = new Date().toISOString();

    await db.entities.ChessGame.update(game.id, patch);
    return { ok: true };
  });

export const listGames = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().min(8).max(200) }))
  .handler(async ({ data, context }) => {
    const resolved = await resolveSession(context.getBase44(), data.token);
    if (!resolved.ok) return { ok: false, error: resolved.error };

    const found = await resolved.db.entities.ChessGame.filter(
      { session_id: resolved.session.id },
      { sort: "-created_date", limit: 10 },
    );
    const games = Array.isArray(found) ? found : found?.items ?? [];
    return { ok: true, games: games.map(view) };
  });