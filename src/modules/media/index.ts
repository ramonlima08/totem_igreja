import "server-only";

import { withDbContext } from "@/db/tenant";

import { composeMedia } from "./compose";
import { LocalDiskMediaStorage } from "./infrastructure/local-disk-media-storage";
import { storageFromEnv } from "./infrastructure/storage-from-env";

// Composition root dos arquivos: o storage é escolhido pelas variáveis de ambiente.
const storage = storageFromEnv(process.env);

export const media = composeMedia(withDbContext, storage);

/** Endereço público de um arquivo a partir da chave guardada em `media.storage_key`. */
export const mediaUrl = (storageKey: string) => storage.publicUrl(storageKey);

/** Storage em disco, quando é o caso (a rota /media serve os arquivos); null com S3. */
export const localMediaStorage = storage instanceof LocalDiskMediaStorage ? storage : null;

export type { StoredImage } from "./domain/media";
export { IMAGE_LIMITS } from "./domain/media";
