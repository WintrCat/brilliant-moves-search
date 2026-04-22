import { Chess, parseUci, NormalMove } from "chessops";
import { PgnNodeData } from "chessops/pgn";
import { parseSan } from "chessops/san";
import { EngineLine, Evaluation } from "wintrchess/engine";
import { beforeMove, contextualizeMove } from "wintrchess/types";

import { ClassifiableMove, ClassifiedMove } from "./types";
import {
    createClassifyContexts,
    wplClassify,
    evaluateBrilliantMove
} from "wintrchess/classify";

const EVAL_REGEX = /\[%eval (#?)(-?\d+(?:.\d+)?)\]/;

export function parseEvalComment(comments: string[]): Evaluation | undefined {
    const evaluationParts = comments
        .find(cm => cm.startsWith("[%eval"))
        ?.match(EVAL_REGEX)
        ?.slice(1, 3);
    if (!evaluationParts) return;

    const [ type, valueString ] = evaluationParts;
    if (type == undefined || !valueString) return;

    const value = Number(valueString);
    if (isNaN(value)) return;

    return {
        type: type == "#" ? "mate" : "cp",
        value: value * (type == "#" ? 1 : 100)
    };
}

export function mockEngineLine(evaluation: Evaluation): EngineLine {
    return {
        depth: 18,
        evaluation: evaluation,
        index: 1,
        moves: [contextualizeMove(
            Chess.default(), parseUci("e2e4") as NormalMove
        )]
    };
}

export function getClassifiableMoves(mainline: PgnNodeData[]) {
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
                position: board.clone(),
                beforeEvaluation: beforeEvaluation,
                afterEvaluation: afterEvaluation
            });
        } catch {
            break;
        }
    }

    return moves;
}

export function getBrilliantMoves(classifiable: ClassifiableMove[]) {
    const brilliants: ClassifiedMove[] = [];

    for (const move of classifiable) {
        try {
            const { previous, current } = createClassifyContexts({
                move: move,
                position: beforeMove(move.position, move),
                engineLines: {
                    previous: [mockEngineLine(move.beforeEvaluation)],
                    current: [mockEngineLine(move.afterEvaluation)]
                }
            });

            if (wplClassify(current.winPercentLoss) != "best") continue;
            
            const hangingPieces = evaluateBrilliantMove(previous, current);
            if (hangingPieces.length == 0) continue;

            brilliants.push({ ...move, hangingPieces });
        } catch {}
    }

    return brilliants;
}