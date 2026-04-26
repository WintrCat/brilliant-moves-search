import { Chess, NormalMove } from "chessops";
import { PgnNodeData } from "chessops/pgn";
import { makeFen } from "chessops/fen";
import { parseSan } from "chessops/san";
import {
    createClassifyContexts,
    wplClassify,
    evaluateBrilliantMove
} from "wintrchess/classify";
import { contextualizeMove } from "wintrchess/types";

import { parseEvalComment, mockEngineLine } from "./utils";
import {
    ClassifiableMove,
    ExtractedMoves,
    SerializedGame,
    SerializedBrilliantMove
} from "./types";

/** Get the moves of the game that are evaluated. */
function getClassifiableMoves(mainline: PgnNodeData[]) {
    const moves: ClassifiableMove[] = [];
    const board = Chess.default();

    let i = -1;
    for (const { san, comments } of mainline) {
        i++;

        const move = parseSan(board, san);
        if (!move) break;

        const beforeBoard = board.clone();
        try { board.play(move); } catch { break; }

        if (!comments) continue;

        const afterEvaluation = parseEvalComment(comments);
        if (!afterEvaluation) continue;

        const lastMoveComments = mainline[i - 1]?.comments;
        if (!lastMoveComments) continue;

        const beforeEvaluation = parseEvalComment(lastMoveComments);
        if (!beforeEvaluation) continue;
        
        try {
            moves.push({
                ...contextualizeMove(beforeBoard, move as NormalMove),
                lastPosition: beforeBoard.clone(),
                beforeEvaluation: beforeEvaluation,
                afterEvaluation: afterEvaluation
            });
        } catch {
            break;
        }
    }

    return moves;
}

/** Extract the different types of moves from a game. */
export function extractMoves(game: SerializedGame): ExtractedMoves {
    const classifiableMoves = getClassifiableMoves(game.moves);

    const brilliantMoves: SerializedBrilliantMove[] = [];

    for (const move of classifiableMoves) {
        try {
            const { previous, current } = createClassifyContexts({
                move: move,
                position: move.lastPosition,
                engineLines: {
                    previous: [mockEngineLine(move.beforeEvaluation)],
                    current: [mockEngineLine(move.afterEvaluation)]
                }
            });

            if (wplClassify(current.winPercentLoss) != "best") continue;
            
            const hangingPieces = evaluateBrilliantMove(previous, current);
            if (hangingPieces.length == 0) continue;

            brilliantMoves.push({
                ...move,
                hangingPieces: hangingPieces,
                lastPosition: makeFen(move.lastPosition.toSetup())
            });
        } catch {}
    }

    return {
        totalCount: game.moves.length,
        classifiableCount: classifiableMoves.length,
        brilliant: brilliantMoves,
        site: game.headers.get("Site") || "unknown"
    };
}