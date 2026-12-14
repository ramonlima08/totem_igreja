/** Lado maior enviado ao servidor; ele ainda reduz para 1920 px e converte para WebP. */
const UPLOAD_MAX_DIMENSION = 2560;
const UPLOAD_JPEG_QUALITY = 0.9;

/**
 * Reduz a foto no próprio navegador antes de enviar: foto de celular (3–8 MB) vira ~1 MB,
 * o envio fica rápido no Wi-Fi da igreja e cabe no limite de requisição da hospedagem.
 * Se o navegador não conseguir ler o arquivo, devolve o original e o servidor decide.
 */
export async function shrinkImage(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, UPLOAD_MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", UPLOAD_JPEG_QUALITY));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
