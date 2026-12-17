import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { requireChurchAccess } from "@/lib/church-access";
import { content } from "@/modules/content";
import { PageHeader } from "@/shared/ui/panel-shell";

import { QrManager } from "./qr-manager";

export const metadata: Metadata = { title: "Pix e redes sociais — Acolhe" };

type Props = PageProps<"/admin/igrejas/[slug]/qrcodes/[modulo]">;

export default function QrCodesPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-white" />}>
      <QrCodes params={params} />
    </Suspense>
  );
}

async function QrCodes({ params }: Pick<Props, "params">) {
  const { slug, modulo } = await params;
  const access = await requireChurchAccess(slug);
  const board = await content.getQrBoard(access, modulo);
  if (!board) notFound();
  return (
    <>
      <PageHeader
        title={board.module.title}
        description={
          board.module.qrKind === "pix"
            ? "Chaves Pix para dízimos e ofertas. Confira cada QR Code com o app do banco antes de deixar no totem."
            : "Redes sociais e links com QR Code. Confira cada QR Code com o celular antes de deixar no totem."
        }
      />
      <QrManager slug={access.tenant.slug} board={board} />
    </>
  );
}
