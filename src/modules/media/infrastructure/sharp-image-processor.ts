import sharp from "sharp";

import { IMAGE_LIMITS, type ProcessedImage } from "../domain/media";
import type { ImageProcessor } from "../domain/ports";

const WEBP_QUALITY = 80;

/** Gira conforme o EXIF da câmera, reduz para caber em 1920 px e converte para WebP (sem metadados). */
export class SharpImageProcessor implements ImageProcessor {
  async toDisplayImage(bytes: Uint8Array): Promise<ProcessedImage | null> {
    try {
      const { data, info } = await sharp(bytes)
        .rotate()
        .resize({
          width: IMAGE_LIMITS.maxDimension,
          height: IMAGE_LIMITS.maxDimension,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: WEBP_QUALITY })
        .toBuffer({ resolveWithObject: true });
      return { bytes: new Uint8Array(data), mimeType: "image/webp", extension: "webp", width: info.width, height: info.height };
    } catch {
      return null;
    }
  }
}
