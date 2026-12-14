import type { RunInContext } from "@/db/context";

import { makeUploadImage } from "./application/upload-image";
import type { MediaStorage } from "./domain/ports";
import { DrizzleMediaRepository } from "./infrastructure/drizzle-media-repository";
import { nodeHasher, uuidGenerator } from "./infrastructure/node-crypto";
import { SharpImageProcessor } from "./infrastructure/sharp-image-processor";

/** Casos de uso de arquivos enviados pela igreja. */
export function composeMedia(run: RunInContext, storage: MediaStorage) {
  return {
    uploadImage: makeUploadImage({
      storage,
      images: new SharpImageProcessor(),
      media: new DrizzleMediaRepository(run),
      hasher: nodeHasher,
      ids: uuidGenerator,
    }),
  };
}
