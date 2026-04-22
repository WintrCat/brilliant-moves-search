import { Chess } from "chessops";
import { ContextualMove } from "wintrchess/types";
import { HangingPiece } from "wintrchess/utils";
import { Evaluation } from "wintrchess/engine";

export interface ClassifiableMove extends ContextualMove {
    position: Chess;
    beforeEvaluation: Evaluation;
    afterEvaluation: Evaluation;
}

export interface ClassifiedMove extends ClassifiableMove {
    hangingPieces: HangingPiece[];
}