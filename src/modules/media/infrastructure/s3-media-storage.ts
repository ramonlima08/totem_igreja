import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

import type { MediaStorage } from "../domain/ports";

export type S3StorageConfig = {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  /** Domínio público do bucket (no R2: domínio próprio ou r2.dev), sem barra no fim. */
  publicUrl: string;
};

/** A chave tem o id do arquivo: o conteúdo nunca muda, então o navegador pode guardar para sempre. */
const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";

/**
 * Storage compatível com S3: Cloudflare R2 (padrão), AWS S3 ou MinIO numa VPS.
 * Trocar de provedor é só trocar as variáveis de ambiente.
 */
export class S3MediaStorage implements MediaStorage {
  private readonly client: S3Client;

  constructor(private readonly config: S3StorageConfig) {
    this.client = new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
      // MinIO e alguns provedores só aceitam o bucket no caminho da URL.
      forcePathStyle: true,
    });
  }

  async put(key: string, bytes: Uint8Array, mimeType: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({ Bucket: this.config.bucket, Key: key, Body: bytes, ContentType: mimeType, CacheControl: IMMUTABLE_CACHE }),
    );
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.config.bucket, Key: key }));
  }

  publicUrl(key: string): string {
    return `${this.config.publicUrl}/${key}`;
  }
}
