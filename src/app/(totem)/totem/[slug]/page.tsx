import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { kiosk } from "@/modules/kiosk";
import { BrandMark } from "@/shared/ui/brand-mark";

import { KioskApp } from "../_components/kiosk-app";

export const metadata: Metadata = { title: "Totem" };

// Totem: sem zoom por gesto, tela cheia no tablet.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#1f4759",
};

export default function KioskPage({ params }: PageProps<"/totem/[slug]">) {
  return (
    <Suspense fallback={<Booting />}>
      <KioskLoader params={params} />
    </Suspense>
  );
}

async function KioskLoader({ params }: Pick<PageProps<"/totem/[slug]">, "params">) {
  const { slug } = await params;
  const snapshot = await kiosk.getSnapshot(slug);
  if (!snapshot) notFound();
  return <KioskApp snapshot={snapshot} />;
}

function Booting() {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center gap-6 bg-brand-900 text-white">
      <span className="animate-breathe">
        <BrandMark size={96} />
      </span>
      <p className="text-xl font-semibold text-brand-100">Preparando o totem…</p>
    </div>
  );
}
