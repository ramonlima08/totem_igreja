import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { STORAGE_KEY_PATTERN } from "../domain/media";
import type { MediaStorage } from "../domain/ports";

/** Endereço servido por `src/app/media/[...key]/route.ts`. */
export const LOCAL_MEDIA_ROUTE = "/media";

/**
 * Arquivos numa pasta do servidor. Serve para desenvolvimento e para uma VPS com disco próprio;
 * não funciona na Vercel (o disco de lá é somente leitura e não persiste).
 */
export class LocalDiskMediaStorage implements MediaStorage {
  constructor(private readonly root: string) {}

  async put(key: string, bytes: Uint8Array): Promise<void> {
    const file = this.pathOf(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, bytes);
  }

  async delete(key: string): Promise<void> {
    await rm(this.pathOf(key), { force: true });
  }

  publicUrl(key: string): string {
    return `${LOCAL_MEDIA_ROUTE}/${key}`;
  }

  /** null quando a chave é inválida ou o arquivo não existe. */
  async read(key: string): Promise<Uint8Array | null> {
    if (!STORAGE_KEY_PATTERN.test(key)) return null;
    try {
      return new Uint8Array(await readFile(this.pathOf(key)));
    } catch {
      return null;
    }
  }

  private pathOf(key: string): string {
    if (!STORAGE_KEY_PATTERN.test(key)) throw new Error(`Chave de arquivo inválida: ${key}`);
    return path.join(this.root, ...key.split("/"));
  }
}
