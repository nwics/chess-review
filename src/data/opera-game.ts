import type { GameRecord, PositionEval } from "@/lib/review/types";
import analysis from "./opera-game.analysis.json";

/** Paris Opera, 1858. Analysis recorded with Stockfish 19, MultiPV 2, depth 18-22. */
export const operaGame: GameRecord = {
  white: { name: "Paul Morphy" },
  black: { name: "Duke Karl / Count Isouard" },
  event: "Paris Opera, 1858",
  result: "1-0",
  opening: "Philidor Defense",
  bookPlies: 5,
  pgn: "1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0",
  intro: {
    title: "Paul Morphy wins the Opera Game",
    body: "Paris Opera, 1858, Philidor Defense. White played 3 brilliant moves and finished with a queen sacrifice. Let's see how it happened.",
  },
  notes: {
    6: "The pin looks active, but it does nothing for the e5 pawn. White can take on e5 and force Black to give up the bishop. Developing with Nf6 was calmer.",
    8: "Black trades to avoid dropping a pawn, but hands White the bishop pair and an active queen. The engine prefers Nc6, giving up the pawn for quick development.",
    11: "A natural developing move that threatens mate on f7. The engine likes Qb3 a little more, hitting b7 right away.",
    12: "This stops the mate on f7 but overlooks a double attack: Qb3 now hits both f7 and b7. Qf6 would have covered f7 while offering a queen trade.",
    13: "One queen move, two targets: f7 and b7. Black cannot comfortably defend both. This is the only move that makes full use of Black's slip.",
    14: "Black guards f7 and prepares Qb4+, which would force queens off if White grabs on b7. It is the most stubborn defense available.",
    15: "Morphy skips the b7 pawn, because Qxb7 allows Qb4+ and a queen trade. The engine would still take it, but fast development keeps a large advantage.",
    17: "The knight on f6 is now pinned to the queen, and White is ready to castle long. Development is almost complete.",
    18: "Black tries to chase the bishop away while the king is still stuck in the center. That is exactly when lines should stay closed: Nxb5 tears the position open.",
    19: "Morphy gives up the knight for two pawns and open lines. After cxb5 Bxb5+ the Black king is trapped in the center with no safe way out.",
    20: "Accepting the piece runs into Bxb5+. Qb4+ would have forced the queens off and limited the damage.",
    21: "The bishop recaptures with check, and White already has two pawns for the piece. Black's king can no longer castle easily and the pieces are tied up.",
    23: "White castles and puts a rook on the d-file in a single move. The knight on d7 is pinned and now under attack by two pieces.",
    25: "Another sacrifice, this time a rook for a knight. It clears the way for the last rook to reach d1 with every White piece in the attack.",
    27: "White's last idle piece joins in. The rook on d7 is pinned to the king and the knight on f6 is pinned to the queen, so Black is nearly out of useful moves.",
    28: "Black breaks the pin on the f6 knight and offers a queen trade. It is close to the best try, but the position is already lost.",
    29: "White takes the rook with check. If the knight recaptures, the b8 square is left for a famous finish.",
    30: "This recapture allows a forced mate in two. Qxd7 would have held out longer, although the position was already lost.",
    31: "A queen sacrifice to finish the game. The knight has to capture on b8, and that opens the d-file for the rook.",
    32: "The only legal move. The knight leaves d7 and the rook now has a clear path to d8.",
    33: "Checkmate. The rook and the bishop on g5 finish the job while Black is far ahead in material.",
  },
};

export const operaGameAnalysis = analysis as Record<string, PositionEval>;
