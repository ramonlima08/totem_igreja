import { localMediaStorage } from "@/modules/media";

const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";
const CONTENT_TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" };

/**
 * Serve as imagens quando o storage é o disco (desenvolvimento ou VPS sem S3).
 * Com R2/S3 configurado as imagens vêm direto do bucket e esta rota responde 404.
 */
export async function GET(_request: Request, { params }: RouteContext<"/media/[...key]">) {
  const { key } = await params;
  const storageKey = key.join("/");
  const bytes = localMediaStorage ? await localMediaStorage.read(storageKey) : null;
  if (!bytes) return new Response("Arquivo não encontrado.", { status: 404 });
  const extension = storageKey.slice(storageKey.lastIndexOf(".") + 1);
  return new Response(new Blob([bytes as BlobPart]), {
    headers: {
      "Content-Type": CONTENT_TYPES[extension] ?? "application/octet-stream",
      "Cache-Control": IMMUTABLE_CACHE,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
