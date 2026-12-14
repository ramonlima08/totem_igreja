import { createHash, randomUUID } from "node:crypto";

import type { Hasher, IdGenerator } from "../domain/ports";

export const nodeHasher: Hasher = { sha256: (bytes) => createHash("sha256").update(bytes).digest("hex") };
export const uuidGenerator: IdGenerator = { next: () => randomUUID() };
