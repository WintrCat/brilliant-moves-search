import { createReadStream, createWriteStream } from "fs";
import { createInterface } from "readline";
import { NormalMove } from "chessops";
import { parseSan } from "chessops/san";
import { chessFromFen, withMove, getLegalMoves } from "wintrchess/utils";

// The most hanging pieces in any record is 5.
// This function prints all records that have 5 hanging pieces.
export async function getMostHanging(path: string) {
    const brilliants = createInterface({
        input: createReadStream(path),
        terminal: false
    });

    const fiveBrilliants: string[] = [];

    let i = 0;
    for await (const brilliant of brilliants) {
        if (++i % 10_000 == 0)
            console.log(`viewing brilliancy ${i}...`);

        try {
            const parts = brilliant.split(",");
            const hanging = parts[3]!.split(" ");

            if (hanging.length == 5)
                fiveBrilliants.push(parts.join(","));
        } catch {}
    }

    console.log("best brilliants:");
    console.log(fiveBrilliants.join("\n"));
}

// Filters out all stalemate tricks from a brilliants CSV file.
// Outputs to a given path as a new CSV file.
export async function removeStalemateTricks(
    inputPath: string,
    outputPath: string
) {
    const outputFile = createWriteStream(outputPath);

    const brilliants = createInterface({
        input: createReadStream(inputPath),
        terminal: false
    });

    outputFile.write("fen,san,site,pieces,score\n");

    let i = 0;
    for await (const brilliant of brilliants) {
        if (++i % 10_000 == 0)
            console.log(`checking brilliancy ${i} for stalemate tricks...`);

        try {
            const parts = brilliant.split(",");

            const position = chessFromFen(parts[0]!);
            const move = parseSan(position, parts[1]!) as NormalMove;

            const afterPos = withMove(position, move);

            const legalResponses = getLegalMoves(afterPos).toArray();
            const legalCaptures = legalResponses.filter(res => res.captured);

            const validResponses = legalCaptures.length > 0
                ? legalCaptures : legalResponses;

            if (validResponses.every(cap => (
                withMove(afterPos, cap).isStalemate()
            ))) continue;

            outputFile.write(parts.join(",") + "\n");
        } catch {}
    }

    outputFile.end();
}