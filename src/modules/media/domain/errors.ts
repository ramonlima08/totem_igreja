import { domainError } from "@/shared/kernel/errors";

import { IMAGE_LIMITS } from "./media";

const MEGABYTE = 1024 * 1024;

export const MediaErrors = {
  empty: () => domainError("media_empty", "Escolha uma imagem."),
  tooLarge: () => domainError("media_too_large", `A imagem pode ter no máximo ${IMAGE_LIMITS.maxUploadBytes / MEGABYTE} MB.`),
  unsupportedType: () => domainError("media_unsupported_type", "Envie uma imagem JPG, PNG ou WebP."),
  unreadable: () => domainError("media_unreadable", "Não foi possível ler esta imagem. Tente outra foto."),
  storageUnavailable: () =>
    domainError("media_storage_unavailable", "O envio de imagens não está disponível agora. Tente de novo em instantes."),
};
