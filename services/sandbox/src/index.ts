import { createHealthSnapshot } from "@vibe-interview/shared";

const port = Number(process.env.PORT ?? 4002);

const snapshot = createHealthSnapshot("sandbox", port);

console.log(`[sandbox] booting on :${port}`);
console.log(JSON.stringify(snapshot, null, 2));

