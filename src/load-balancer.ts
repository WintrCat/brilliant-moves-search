import { cpus } from "os";
import { Worker } from "worker_threads";
import { range } from "es-toolkit";
import { Game, PgnNodeData } from "chessops/pgn";

import { ExtractedMoves, SerializedGame } from "./types";

export interface WorkerPayload<Data> {
    data: Data;
    taskIndex: number;
}

function serializeGame(game: Game<PgnNodeData>): SerializedGame {
    return { ...game, moves: [...game.moves.mainline()] };
}

export function roundRobinExtractor(workerCount = cpus().length) {
    const workers = range(workerCount).map(() => {
        const worker = new Worker("./dist/worker.js");
        worker.setMaxListeners(Infinity);

        return worker;
    });

    console.log(`created extractor with ${workerCount} workers.`);

    let workerIndex = 0;
    let taskIndex = 0;

    return (game: Game<PgnNodeData>) => {
        const currentWorkerIndex = workerIndex;
        workerIndex = (workerIndex + 1) % workers.length;

        const currentTaskIndex = taskIndex;
        taskIndex++;

        return new Promise<ExtractedMoves>((res, rej) => {
            const worker = workers[currentWorkerIndex];
            if (!worker) throw new Error("worker not available.");

            const resolveExtracted = (ctx: WorkerPayload<ExtractedMoves>) => {
                if (ctx.taskIndex != currentTaskIndex) return;

                res(ctx.data);
                worker.off("message", resolveExtracted);
                worker.off("error", rej);
            };

            worker.on("message", resolveExtracted);
            worker.on("error", rej);
            
            worker.postMessage({
                data: serializeGame(game),
                taskIndex: currentTaskIndex
            } satisfies WorkerPayload<SerializedGame>);
        });
    };
}