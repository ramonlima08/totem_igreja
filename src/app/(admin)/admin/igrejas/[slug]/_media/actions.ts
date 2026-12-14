"use server";

import { requireChurchAccess } from "@/lib/church-access";
import { media } from "@/modules/media";

export type UploadImageResult = { ok: true; image: { id: string; url: string } } | { ok: false; message: string };

/** Envio de imagem do painel. Devolve o id para o formulário salvar junto com o conteúdo. */
export async function uploadImageAction(slug: string, formData: FormData): Promise<UploadImageResult> {
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, message: "Escolha uma imagem." };
  const access = await requireChurchAccess(slug);
  const result = await media.uploadImage(access, {
    bytes: new Uint8Array(await file.arrayBuffer()),
    name: file.name,
    mimeType: file.type,
  });
  if (!result.ok) return { ok: false, message: result.error.message };
  return { ok: true, image: { id: result.value.id, url: result.value.url } };
}
