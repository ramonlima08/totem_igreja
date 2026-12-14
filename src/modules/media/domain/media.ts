/** Imagem enviada pela igreja, já pronta para o totem. O arquivo fica no storage; o banco guarda os dados. */
export type StoredImage = { id: string; url: string; width: number; height: number; sizeBytes: number };

/** Arquivo como chegou do formulário. */
export type IncomingFile = { bytes: Uint8Array; name: string; mimeType: string };

/** Imagem depois da compressão (WebP, lado maior até `MAX_DIMENSION`). */
export type ProcessedImage = { bytes: Uint8Array; mimeType: string; extension: string; width: number; height: number };

export const IMAGE_LIMITS = {
  /** O painel reduz a foto antes de enviar; isto é só a trava do servidor. */
  maxUploadBytes: 4 * 1024 * 1024,
  /** Tela cheia do totem. */
  maxDimension: 1920,
  acceptedTypes: ["image/jpeg", "image/png", "image/webp"] as readonly string[],
} as const;

/** Chave no storage: pasta da igreja + id. Nunca vem do usuário. */
export const storageKeyFor = (tenantId: string, fileId: string, extension: string) => `${tenantId}/${fileId}.${extension}`;

/** Formato aceito ao servir/ler uma chave (evita caminho arbitrário no disco). */
export const STORAGE_KEY_PATTERN = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]{2,5}$/;
