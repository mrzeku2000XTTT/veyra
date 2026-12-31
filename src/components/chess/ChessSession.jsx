import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { useServerFn } from "@tanstack/react-start";
import { listGames, saveGame, startGame } from "@/lib/game-fns";
import { chooseBotMove } from "@/lib/bot";
import ChessBoard from "@/components/chess/ChessBoard";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

const deriveStatus = (game) => {
  if (game.isCheckmate()) return game.turn() === "w" ? "lost" : "won";
  if (game.isStalemate() || game.isDraw() || game.isInsufficientMaterial()) return "drawn";
  return "active";
};

const RESULT_COPY = {
  won: "Checkmate. The session did what it promised, and you won.",
  lost: "Checkmate, for the bot. Same session, no extra authority.",
  drawn: "Drawn. Nobody converted, nothing was granted.",
};

export default function ChessSession({ token, locked, onSessionRefused }) {
  const listFn = useServerFn(listGames);
  const startFn = useServerFn(startGame);
  const saveFn = useServerFn(saveGame);

  const gameRef = useRef(null);
  const botTimer = useRef(null);
  const [fen, setFen] = useState(START_FEN);
  const [moves, setMoves] = useState([]);
  const [status, setStatus] = useState("active");
  const [selected, setSelected] = useState(null);
  const [thinking, setThinking] = useState(false);
  const [gameId, setGameId] = useState(null);
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);

  const sync = () => {
    const game = gameRef.current;
    setFen(game.fen());
    setMoves(game.history());
    setStatus(deriveStatus(game));
  };

  const saves = useRef(Promise.resolve());
  const persist = (game, id, result) => {
    const request = {
      data: {
        token,
        gameId: id,
        fen: game.fen(),
        pgn: game.pgn(),
        movesCount: game.history().length,
        status: result,
      },
    };
    saves.current = saves.current.then(async () => {
      const reply = await saveFn(request);
      if (!reply?.ok) onSessionRefused?.(reply?.error || "Save rejected.");
    }).catch(() => setNotice("Could not save this move. Check your connection."));
    return saves.current;
  };

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const existing = await listFn({ data: { token } });
      if (cancelled) return;

      if (!existing.ok) {
        onSessionRefused?.(existing.error);
        return;
      }

      const resumable = existing.games.find((g) => g.status === "active" && g.movesCount > 0);
      if (resumable) {
        const game = new Chess();
        try {
          game.loadPgn(resumable.pgn);
        } catch {
          game.load(START_FEN);
        }
        gameRef.current = game;
        setGameId(resumable.id);
        sync();
        setReady(true);
        return;
      }

      const created = await startFn({ data: { token, playerColor: "white" } });
      if (cancelled) return;
      if (!created.ok) {
        onSessionRefused?.(created.error);
        return;
      }
      gameRef.current = new Chess();
      setGameId(created.game.id);
      sync();
      setReady(true);
    })();

    return () => {
      cancelled = true;
      if (botTimer.current) clearTimeout(botTimer.current);
    };
  }, [token]);

  const lastMove = useMemo(() => {
    if (!gameRef.current) return null;
    const history = gameRef.current.history({ verbose: true });
    const last = history[history.length - 1];
    return last ? { from: last.from, to: last.to } : null;
  }, [fen]);

  const targets = useMemo(() => {
    if (!selected || !gameRef.current) return [];
    return gameRef.current
      .moves({ square: selected, verbose: true })
      .map((move) => move.to);
  }, [selected, fen]);

  const runBot = () => {
    const game = gameRef.current;
    setThinking(true);
    botTimer.current = setTimeout(() => {
      const choice = chooseBotMove(game);
      if (choice) game.move(choice);
      sync();
      const result = deriveStatus(game);
      persist(game, gameId, result);
      setThinking(false);
    }, 400);
  };

  const playMove = (from, to) => {
    const game = gameRef.current;
    try {
      game.move({ from, to, promotion: "q" });
    } catch {
      return;
    }
    setSelected(null);
    sync();
    const result = deriveStatus(game);
    persist(game, gameId, result);
    if (result === "active") runBot();
  };

  const onSquare = (square) => {
    const game = gameRef.current;
    if (!game || !ready || locked || thinking || status !== "active") return;
    if (game.turn() !== "w") return;

    if (selected) {
      const legal = game.moves({ square: selected, verbose: true }).some((m) => m.to === square);
      if (legal) {
        playMove(selected, square);
        return;
      }
    }

    const piece = game.get(square);
    setSelected(piece && piece.color === "w" ? square : null);
  };

  const newGame = async () => {
    setNotice("");
    const created = await startFn({ data: { token, playerColor: "white" } });
    if (!created.ok) {
      setNotice(created.error);
      return;
    }
    gameRef.current = new Chess();
    setGameId(created.game.id);
    setSelected(null);
    sync();
  };

  const pairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push([moves[i], moves[i + 1]]);
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
      <div>
        <ChessBoard
          board={gameRef.current?.board() ?? new Chess().board()}
          selected={selected}
          targets={targets}
          lastMove={lastMove}
          locked={locked || status !== "active" || thinking}
          onSquare={onSquare}
        />
        <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
          You are white · promotions auto-queen · session required for saves
        </p>
      </div>

      <aside className="flex flex-col gap-6">
        <div>
          <p className="eyebrow">State</p>
          <p className="mt-2 text-[14px] leading-[1.6]">
            {locked
              ? "The session ended. The board is locked."
              : status === "active"
                ? thinking
                  ? "The bot is moving…"
                  : "Your move."
                : RESULT_COPY[status]}
          </p>
          {notice && <p className="mt-2 text-[12px] text-destructive">{notice}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <p className="eyebrow">Moves</p>
            <span className="font-mono text-[10px] text-muted-foreground">{moves.length}</span>
          </div>
          <div className="mt-2 max-h-64 overflow-y-auto border-t border-border">
            {pairs.length === 0 && (
              <p className="py-4 text-[12.5px] text-muted-foreground">No moves yet.</p>
            )}
            {pairs.map(([white, black], index) => (
              <div
                key={index}
                className="grid grid-cols-[2rem_1fr_1fr] gap-2 border-b border-border py-1.5 font-mono text-[11px]"
              >
                <span className="text-muted-foreground">{index + 1}.</span>
                <span>{white}</span>
                <span className="text-muted-foreground">{black ?? ""}</span>
              </div>
            ))}
          </div>
        </div>

        <button type="button" onClick={newGame} className="btn-ghost w-full justify-center py-2.5">
          New game
        </button>

        <p className="font-mono text-[10px] leading-[1.8] text-muted-foreground">
          The bot is one ply and greedy. It is here to prove the grant works, not to play well.
        </p>
      </aside>
    </div>
  );
}