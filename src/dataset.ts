import {
    createReadStream,
    createWriteStream,
    readFileSync,
    rmSync
} from "fs";
import { createInterface } from "readline";
import { spawnSync } from "child_process";
import { pipeline } from "stream/promises";
import { parsePgn } from "chessops/pgn";

export function getPGNEndpoints() {
    return readFileSync("./resources/urls.txt", "utf-8")
        .split("\n")
        .reverse();
}

export async function* getPGNGames(path: string) {
    const rl = createInterface({
        input: createReadStream(path),
        terminal: false
    });

    let lines: string[] = [];
    let emptyLineCount = 0;

    for await (const line of rl) {
        if (line.length == 0) {
            emptyLineCount++;

            if (emptyLineCount % 2 == 0) {
                try {
                    const collectedGame = parsePgn(lines.join("\n"))[0];
                    if (collectedGame) yield collectedGame;
                } catch {}

                lines = [];
                continue;
            }
        }

        lines.push(line);
    }

    try {
        const collectedGame = parsePgn(lines.join("\n"))[0];
        if (collectedGame) yield collectedGame;
    } catch {}
}

export async function* getDatasetGames() {
    const urls = getPGNEndpoints();

    for (const url of urls) {
        console.log(`getting dataset games from url: ${url}`);

        console.log("fetching...");
        const response = (await fetch(url)).body;

        if (!response) {
            console.log(`failed to fetch: ${url}`);
            continue;
        }

        const zstPath = `./resources/${url.split("/").at(-1)?.trim()}`;
        const pgnPath = zstPath?.replace(/\.zst$/, "").trim();

        console.log("streaming fetch response to disk...");
        await pipeline(response, createWriteStream(zstPath));

        console.log("decompressing zst to pgn...");
        spawnSync(`zstd -f -d ${zstPath} -o ${pgnPath}`, {
            shell: true, stdio: "inherit"
        });

        console.log("yielding games from pgn...");
        yield* getPGNGames(pgnPath);

        console.log("deleting current dataset file...");
        rmSync(zstPath);
        rmSync(pgnPath);
    }
}