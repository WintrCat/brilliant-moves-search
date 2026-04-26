import { parentPort } from "worker_threads";

import { extractMoves } from "./extract-moves";
import { WorkerPayload } from "./load-balancer";
import { ExtractedMoves, SerializedGame } from "./types";

parentPort?.on("message", (payload: WorkerPayload<SerializedGame>) => {
    parentPort?.postMessage({
        data: extractMoves(payload.data),
        taskIndex: payload.taskIndex
    } satisfies WorkerPayload<ExtractedMoves>);
});