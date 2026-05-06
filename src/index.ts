import { createWriteStream } from "fs";
import { round } from "es-toolkit";
import { makeSquare } from "chessops";
import { makeFen } from "chessops/fen";
import { makeSan } from "chessops/san";
import { chessFromFen } from "wintrchess/utils";

import { getDatasetGames } from "./dataset";
import { roundRobinExtractor } from "./load-balancer";
import { brilliancyScore } from "./utils";

// https://database.lichess.org/
const grandTotalGames = 7_682_162_167;

async function main() {
    const startTime = Date.now();

    const results = createWriteStream("./results.txt");
    const brilliantFile = createWriteStream("./brilliants.csv");

    const extractor = roundRobinExtractor();

    // Write CSV columns to top of brilliant file
    brilliantFile.write("fen,san,site,pieces,score\n");

    const stats = {
        totalGames: 0,
        totalMoves: 0,
        classifiableGames: 0,
        classifiableMoves: 0,
        brilliantGames: 0,
        brilliantMoves: 0
    };

    for await (const game of getDatasetGames()) {
        stats.totalGames++;

        if (stats.totalGames % 10_000 == 0) {
            const elapsed = Date.now() - startTime;
            const entireElapsedEst = (elapsed / stats.totalGames)
                * grandTotalGames;

            const etaHours = (entireElapsedEst - elapsed) / 3_600_000;
            const etaMinutes = (entireElapsedEst - elapsed) / 60_000;

            console.log(
                `searching game ${stats.totalGames} `
                + `(${stats.classifiableGames} evaluated,`
                + ` ${stats.brilliantGames} with brilliants,`
                + ` ${stats.classifiableMoves} evaluated moves,`
                + ` ${stats.brilliantMoves} brilliant moves)`
                + ` ETA: ${etaHours} hours~ (= ${etaMinutes} minutes)`
            );
        }

        // get all the groups of moves
        extractor(game).then(moves => {
            stats.totalMoves += moves.totalCount;
            stats.classifiableMoves += moves.classifiableCount;
            stats.brilliantMoves += moves.brilliant.length;

            if (moves.classifiableCount > 0) stats.classifiableGames++;
            if (moves.brilliant.length > 0) stats.brilliantGames++;

            // put each brilliant to the output file
            for (const brilliant of moves.brilliant) {
                const hangingPieceSquares = brilliant.hangingPieces
                    .map(piece => makeSquare(piece.square));

                const lastPosition = chessFromFen(brilliant.lastPosition);

                brilliantFile.write([
                    makeFen(lastPosition.toSetup()),
                    makeSan(lastPosition, brilliant),
                    moves.site,
                    hangingPieceSquares.join(" "),
                    brilliancyScore(
                        lastPosition,
                        brilliant,
                        brilliant.hangingPieces
                    )
                ].join(",") + "\n");
            }
        });
    }

    // Compile statistics into output file
    const evaluatedPct = round(
        (stats.classifiableGames / stats.totalGames) * 100, 2
    );

    const evaluatedMovesPct = round(
        (stats.classifiableMoves / stats.totalMoves) * 100, 2
    );

    const brilliantPct = round(
        (stats.brilliantGames / stats.classifiableGames) * 100, 2
    );

    const brilliantMovesPct = round(
        (stats.brilliantMoves / stats.classifiableMoves) * 100, 2
    );

    results.write(`A total of ${stats.totalGames} were searched,\n`);
    results.write(`for a total of ${stats.totalMoves} moves.`);
    results.write("\n\nOf the games:\n")
    results.write(`${evaluatedPct}% (${stats.classifiableGames}) had evaluations.\n`);
    results.write(`of that, ${brilliantPct}% (${stats.brilliantGames}) had brilliant moves in them.`);
    results.write("\n\nOf the moves:\n")
    results.write(`${evaluatedMovesPct}% (${stats.classifiableMoves}) were evaluated.\n`);
    results.write(`of that, ${brilliantMovesPct}% (${stats.brilliantMoves}) were brilliant.\n`);

    results.end();
    brilliantFile.end();
}

main();