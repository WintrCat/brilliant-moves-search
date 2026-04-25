import { SquareSet } from "chessops";
import { round, sumBy } from "es-toolkit";
import {
    evaluateExchange,
    PIECE_VALUES,
    squareSetOf,
    withMove
} from "wintrchess/utils";

import { ClassifiedMove } from "./types";

export function brilliancyScore(move: ClassifiedMove) {
    return sumBy(move.hangingPieces, piece => {
        const attackerMoves = piece.exchange.initialAttackerMoves;

        // pieces that can take with an actual material gain
        const threatenerMoves = attackerMoves.filter(attacker => {
            return evaluateExchange(move.position, piece.square, {
                move: move,
                excludedCapturers: depth => depth == 0
                    ? SquareSet.full().xor(squareSetOf(attacker.from))
                    : SquareSet.empty()
            }).evaluation > 0;
        });

        const rawScore = sumBy(threatenerMoves, attack => {
            const attackerValue = PIECE_VALUES[attack.piece.role];
            const normalisedAttackerValue = isFinite(attackerValue)
                ? attackerValue : 2;

            return PIECE_VALUES[piece.role]
                * (withMove(move.position, attack).isCheck() ? 1.5 : 1)
                * (1 + (10 - normalisedAttackerValue) / 30)
        });

        return round(rawScore, 2);
    });
}