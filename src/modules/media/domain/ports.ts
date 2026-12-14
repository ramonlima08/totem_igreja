import type { ChurchScope } from "@/shared/kernel/church-scope";

import type { ProcessedImage } from "./media";

/** Onde os arquivos ficam (Cloudflare R2, MinIO, disco da VPS...). */
export interface MediaStorage {
  put(key: string, bytes: Uint8Array, mimeType: string): Promise<void>;
  delete(key: string): Promise<void>;
  /** Endereço público para o totem e o painel carregarem o arquivo. */
  publicUrl(key: string): string;
}

/** Comprime e padroniza a imagem; null quando o arquivo não é uma imagem válida. */
export interface ImageProcessor {
  toDisplayImage(bytes: Uint8Array): Promise<ProcessedImage | null>;
}

export type MediaRecord = { id: string; storageKey: string; width: number; height: number; sizeBytes: number };
export type NewMediaRecord = MediaRecord & { originalName: string; mimeType: string; sha256: string; uploadedBy: string };

export interface MediaRepository {
  findBySha256(scope: ChurchScope, sha256: string): Promise<MediaRecord | null>;
  create(scope: ChurchScope, record: NewMediaRecord): Promise<void>;
}

export interface Hasher {
  sha256(bytes: Uint8Array): string;
}

export interface IdGenerator {
  next(): string;
}
