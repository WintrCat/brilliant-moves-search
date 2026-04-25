import { createWriteStream } from "fs";
import { round } from "es-toolkit";
import { makeFen } from "chessops/fen";
import { makeSan } from "chessops/san";
import { beforeMove } from "wintrchess/types";

import { getBrilliantMoves, getClassifiableMoves } from "./utils";
import { getDatasetGames } from "./dataset";
import { brilliancyScore } from "./brilliancy";
import { makeSquare } from "chessops";

async function main() {
    const prog = createWriteStream("./progress.txt");
    const brilliantFile = createWriteStream("./brilliants.csv");

    // Write CSV columns to top of brilliant file
    brilliantFile.write("fen,san,pieces,score\n");

    const stats = {
        totalGames: 0,
        totalMoves: 0,
        evaluatedGames: 0,
        evaluatedMoves: 0,
        brilliantGames: 0,
        brilliantMoves: 0
    };

    for await (const game of getDatasetGames()) {
        stats.totalGames++;

        if (stats.totalGames % 10_000 == 0)
            console.log(`searching game ${stats.totalGames}...`);

        // get all the groups of moves
        const mainline = [...game.moves.mainline()];
        stats.totalMoves += mainline.length;

        const classifiable = getClassifiableMoves(mainline);
        stats.evaluatedMoves += classifiable.length;
        if (classifiable.length > 0) stats.evaluatedGames++;

        const brilliants = getBrilliantMoves(classifiable);
        stats.brilliantMoves += brilliants.length;
        if (brilliants.length > 0) stats.brilliantGames++;

        // put each brilliant to the output file
        for (const brilliant of brilliants) {
            const beforePos = beforeMove(brilliant.position, brilliant);

            const hangingPieceSquares = brilliant.hangingPieces
                .map(piece => makeSquare(piece.square));

            brilliantFile.write([
                makeFen(beforePos.toSetup()),
                makeSan(beforePos, brilliant),
                hangingPieceSquares.join(" "),
                brilliancyScore(brilliant)
            ].join(",") + "\n");
        }
    }

    // Compile statistics into output file
    const evaluatedPct = round(
        (stats.evaluatedGames / stats.totalGames) * 100, 2
    );

    const evaluatedMovesPct = round(
        (stats.evaluatedMoves / stats.totalMoves) * 100, 2
    );

    const brilliantPct = round(
        (stats.brilliantGames / stats.evaluatedGames) * 100, 2
    );

    const brilliantMovesPct = round(
        (stats.brilliantMoves / stats.evaluatedMoves) * 100, 2
    );

    prog.write(`A total of ${stats.totalGames} were searched,\n`);
    prog.write(`for a total of ${stats.totalMoves} moves.`);
    prog.write("\n\nOf the games:\n")
    prog.write(`${evaluatedPct}% (${stats.evaluatedGames}) had evaluations.\n`);
    prog.write(`of that, ${brilliantPct}% (${stats.brilliantGames}) had brilliant moves in them.`);
    prog.write("\n\nOf the moves:\n")
    prog.write(`${evaluatedMovesPct}% (${stats.evaluatedMoves}) were evaluated.\n`);
    prog.write(`of that, ${brilliantMovesPct}% (${stats.brilliantMoves}) were brilliant.\n`);

    prog.end();
    brilliantFile.end();
}

main();