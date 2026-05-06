import { Chess, parseUci, NormalMove, SquareSet, Role } from "chessops";
import { sumBy, round, uniqBy } from "es-toolkit";
import { contextualizeMove } from "wintrchess/types";
import {
    HangingPiece,
    isHanging,
    PIECE_VALUES,
    withMove
} from "wintrchess/utils";
import { EngineLine, Evaluation } from "wintrchess/engine";

export function parseEvalComment(comments: string[]): Evaluation | undefined {
    const evaluationParts = comments
        .find(cm => cm.startsWith("[%eval"))
        ?.match(/\[%eval (#?)(-?\d+(?:.\d+)?)\]/)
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

export function brilliancyScore(
    lastPosition: Chess,
    move: NormalMove,
    hangingPieces: HangingPiece[]
) {
    return sumBy(hangingPieces, piece => {
        const position = withMove(lastPosition, move);
        const attackerMoves = uniqBy(
            piece.exchange.initialAttackerMoves,
            move => move.from
        ).map(move => ({
            ...move,
            promotion: move.promotion ? ("queen" as Role) : undefined
        }));

        // pieces that can take with an actual material gain
        const threatenerMoves = attackerMoves.filter(attacker => (
            isHanging(position, piece.square, {
                move: contextualizeMove(lastPosition, move),
                excludedCapturers: depth => depth == 0
                    ? SquareSet.full().xor(SquareSet.fromSquare(attacker.from))
                    : SquareSet.empty()
            })
        ));

        const rawScore = sumBy(threatenerMoves, attack => {
            const attackerValue = PIECE_VALUES[attack.piece.role];
            const normalisedAttackerValue = isFinite(attackerValue)
                ? attackerValue : 2;

            return PIECE_VALUES[piece.role]
                * (withMove(position, attack).isCheck() ? 1.3 : 1)
                * (1 + (10 - normalisedAttackerValue) / 30)
        });

        return round(rawScore, 2);
    });
}