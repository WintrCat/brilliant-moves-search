import { SquareSet } from "chessops";
import {
    evaluateExchange,
    getAttackerMoves,
    PIECE_VALUES,
    squareSetOf,
    withMove
} from "wintrchess/utils";
import { sumBy } from "es-toolkit";

import { ClassifiedMove } from "./types";

export function brilliancyScore(move: ClassifiedMove) {
    return sumBy(move.hangingPieces, piece => {
        const attackerMoves = getAttackerMoves(move.position, piece.square);

        // pieces that can take with an actual material gain
        const threatenerMoves = attackerMoves.filter(attacker => {
            return evaluateExchange(move.position, piece.square, {
                move: move,
                excludedCapturers: depth => depth == 0
                    ? SquareSet.full().xor(squareSetOf(attacker.from))
                    : SquareSet.empty()
            }).evaluation > 0;
        });

        const checkMultiplier = threatenerMoves.some(threat => (
            withMove(move.position, threat).isCheck()
        )) ? 1.5 : 1;

        return PIECE_VALUES[piece.role]
            * threatenerMoves.length
            * checkMultiplier;
    });
}