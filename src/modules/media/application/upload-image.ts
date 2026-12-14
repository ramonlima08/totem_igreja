import type { ChurchAccess } from "@/shared/kernel/church-access";
import { scopeOf } from "@/shared/kernel/church-scope";
import type { DomainError } from "@/shared/kernel/errors";
import { err, ok, type Result } from "@/shared/kernel/result";

import { MediaErrors } from "../domain/errors";
import { IMAGE_LIMITS, storageKeyFor, type IncomingFile, type StoredImage } from "../domain/media";
import type { Hasher, IdGenerator, ImageProcessor, MediaRecord, MediaRepository, MediaStorage } from "../domain/ports";

type Deps = { storage: MediaStorage; images: ImageProcessor; media: MediaRepository; hasher: Hasher; ids: IdGenerator };

const ORIGINAL_NAME_MAX = 200;

/**
 * Recebe uma imagem do painel, comprime (WebP, até 1920 px), guarda no storage e registra em `media`.
 * A mesma imagem enviada de novo pela igreja reaproveita o arquivo que já existe.
 */
export function makeUploadImage({ storage, images, media, hasher, ids }: Deps) {
  const toStored = (record: MediaRecord): StoredImage => ({
    id: record.id,
    url: storage.publicUrl(record.storageKey),
    width: record.width,
    height: record.height,
    sizeBytes: record.sizeBytes,
  });

  return async function uploadImage(access: ChurchAccess, file: IncomingFile): Promise<Result<StoredImage, DomainError>> {
    if (file.bytes.byteLength === 0) return err(MediaErrors.empty());
    if (file.bytes.byteLength > IMAGE_LIMITS.maxUploadBytes) return err(MediaErrors.tooLarge());
    if (!IMAGE_LIMITS.acceptedTypes.includes(file.mimeType)) return err(MediaErrors.unsupportedType());

    const image = await images.toDisplayImage(file.bytes);
    if (!image) return err(MediaErrors.unreadable());

    const scope = scopeOf(access);
    const sha256 = hasher.sha256(image.bytes);
    const existing = await media.findBySha256(scope, sha256);
    if (existing) return ok(toStored(existing));

    const id = ids.next();
    const record: MediaRecord = {
      id,
      storageKey: storageKeyFor(access.tenant.id, id, image.extension),
      width: image.width,
      height: image.height,
      sizeBytes: image.bytes.byteLength,
    };
    try {
      await storage.put(record.storageKey, image.bytes, image.mimeType);
    } catch (error) {
      console.error("Falha ao gravar imagem no storage", error);
      return err(MediaErrors.storageUnavailable());
    }
    try {
      await media.create(scope, {
        ...record,
        originalName: file.name.slice(0, ORIGINAL_NAME_MAX),
        mimeType: image.mimeType,
        sha256,
        uploadedBy: access.userId,
      });
    } catch (error) {
      await storage.delete(record.storageKey).catch(() => undefined);
      throw error;
    }
    return ok(toStored(record));
  };
}
