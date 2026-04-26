import { Chess } from "chessops";
import { ContextualMove } from "wintrchess/types";
import { HangingPiece } from "wintrchess/utils";
import { Evaluation } from "wintrchess/engine";
import { Game, PgnNodeData } from "chessops/pgn";

export type SerializedGame = Omit<Game<PgnNodeData>, "moves">
    & { moves: PgnNodeData[] };

export interface ClassifiableMove extends ContextualMove {
    lastPosition: Chess;
    beforeEvaluation: Evaluation;
    afterEvaluation: Evaluation;
}

export interface BrilliantMove extends ClassifiableMove {
    hangingPieces: HangingPiece[];
}

export type SerializedBrilliantMove = (
    Omit<BrilliantMove, "lastPosition">
    & { lastPosition: string }
)

export interface ExtractedMoves {
    totalCount: number;
    classifiableCount: number;
    brilliant: SerializedBrilliantMove[];
    site: string;
}