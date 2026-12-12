import { buildPixPayload } from "../domain/pix";
import type { KioskReader, QrRenderer, RawModule } from "../domain/ports";
import type { KioskModule, KioskSnapshot } from "../domain/snapshot";

/** Monta o snapshot do totem de uma igreja, com QR Codes e Pix já desenhados. */
export function makeGetKioskSnapshot({ reader, qr }: { reader: KioskReader; qr: QrRenderer }) {
  async function renderModule(module: RawModule): Promise<KioskModule> {
    if (module.type !== "qrcodes") return module;

    const links = await Promise.all(
      module.links.map(async (link) => ({ ...link, qrSvg: await qr.toSvg(link.value) })),
    );
    const pix = await Promise.all(
      module.pix.map(async ({ receiverCity, ...option }) => {
        const copyPaste = buildPixPayload({
          key: option.keyValue,
          receiverName: option.receiverName,
          receiverCity,
          description: option.description,
        });
        return { ...option, copyPaste, qrSvg: await qr.toSvg(copyPaste) };
      }),
    );
    return { ...module, links, pix };
  }

  return async function getKioskSnapshot(slug: string): Promise<KioskSnapshot | null> {
    const tenant = await reader.findTenantBySlug(slug);
    if (!tenant) return null;

    const now = new Date();
    const raw = await reader.loadContent(tenant, now);
    const modules = await Promise.all(raw.modules.map(renderModule));
    return { ...raw, modules, generatedAt: now.toISOString() };
  };
}
