import type { FormSchema, ModuleTypeKey } from "@/shared/kernel/module-types";
import type { QrKind } from "@/shared/kernel/qr-kinds";

import type { KioskModule, KioskSnapshot, ModuleBase, QrLink } from "./snapshot";
import type { SubmissionKind, SubmissionRecord } from "./submission";

export type KioskTenant = { id: string; slug: string; name: string; timezone: string; contentVersion: number };

/** Conteúdo bruto lido do banco; o caso de uso completa (QR Codes, Pix). */
export type RawPix = {
  id: string;
  label: string;
  description: string | null;
  keyType: string;
  keyValue: string;
  receiverName: string;
  receiverCity: string;
};

/** Módulo de QR Codes antes de desenhar os códigos. */
export type RawQrModule = ModuleBase<"qrcodes"> & { qrKind: QrKind; links: Omit<QrLink, "qrSvg">[]; pix: RawPix[] };

export type RawModule = Exclude<KioskModule, { type: "qrcodes" }> | RawQrModule;

export type RawSnapshot = Omit<KioskSnapshot, "generatedAt" | "modules"> & { modules: RawModule[] };

export type SubmissionTarget = {
  moduleType: ModuleTypeKey;
  submissionKind: SubmissionKind | null;
  formSchema: FormSchema | null;
  itemFormSchema: FormSchema | null;
};

export interface KioskReader {
  findTenantBySlug(slug: string): Promise<KioskTenant | null>;
  loadContent(tenant: KioskTenant, now: Date): Promise<RawSnapshot>;
  findSubmissionTarget(tenantId: string, moduleId: string, itemId?: string): Promise<SubmissionTarget | null>;
}

export type { QrRenderer } from "@/shared/kernel/qr";

export type WriteOutcome = "created" | "duplicate" | "full" | "closed";

export interface SubmissionWriter {
  insert(record: SubmissionRecord): Promise<WriteOutcome>;
}
