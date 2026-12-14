import path from "node:path";

import type { MediaStorage } from "../domain/ports";
import { LocalDiskMediaStorage } from "./local-disk-media-storage";
import { S3MediaStorage } from "./s3-media-storage";

type Env = Record<string, string | undefined>;

const DEFAULT_LOCAL_DIR = ".media";
const S3_REQUIRED = ["S3_ENDPOINT", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "S3_PUBLIC_URL"] as const;

/**
 * Com `S3_BUCKET` definido usa o storage S3 (R2, MinIO...); sem ele, grava no disco
 * (`MEDIA_LOCAL_DIR`, padrão `.media/`), que é o caso do desenvolvimento.
 */
export function storageFromEnv(env: Env): MediaStorage {
  const bucket = env.S3_BUCKET?.trim();
  if (!bucket) return new LocalDiskMediaStorage(path.resolve(env.MEDIA_LOCAL_DIR?.trim() || DEFAULT_LOCAL_DIR));

  const missing = S3_REQUIRED.filter((name) => !env[name]?.trim());
  if (missing.length > 0) throw new Error(`S3_BUCKET está definido, mas faltam: ${missing.join(", ")}.`);
  return new S3MediaStorage({
    bucket,
    endpoint: env.S3_ENDPOINT!.trim(),
    region: env.S3_REGION?.trim() || "auto",
    accessKeyId: env.S3_ACCESS_KEY_ID!.trim(),
    secretAccessKey: env.S3_SECRET_ACCESS_KEY!.trim(),
    publicUrl: env.S3_PUBLIC_URL!.trim().replace(/\/+$/, ""),
  });
}
