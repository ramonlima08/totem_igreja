import type { EventTheme } from "@/shared/kernel/event-themes";
import type { KioskOrientation } from "@/shared/kernel/kiosk-orientation";
import type { FormSchema, ModuleTypeKey } from "@/shared/kernel/module-types";
import type { QrKind } from "@/shared/kernel/qr-kinds";

import type { SubmissionKind } from "./submission";

/**
 * Tudo o que o totem precisa para funcionar, num único objeto serializável.
 * É o mesmo formato que será guardado no aparelho para o modo offline.
 * Datas em ISO 8601; o totem formata no fuso da igreja.
 */
export type KioskSnapshot = {
  tenant: { id: string; slug: string; name: string; timezone: string; orientation: KioskOrientation };
  generatedAt: string;
  contentVersion: number;
  modules: KioskModule[];
  /** Artes da tela de descanso, na ordem escolhida pela igreja. */
  standby: StandbyArt[];
};

/** Imagem com o tamanho real: o totem decide se preenche o espaço ou mostra inteira. */
export type KioskImage = { url: string; width: number; height: number };

export type StandbyArt = { id: string; title: string; durationS: number; image: KioskImage };

export type { EventTheme } from "@/shared/kernel/event-themes";

export type ModuleBase<T extends ModuleTypeKey> = {
  id: string;
  type: T;
  slug: string;
  title: string;
  subtitle: string | null;
  icon: string | null;
  formSchema: FormSchema | null;
  /** Tipo de envio que o formulário do módulo gera (oração, voluntário…); null = padrão do tipo. */
  submissionKind: SubmissionKind | null;
};

export type PageSection = {
  kind: "text" | "image" | "quote" | "values" | "contact";
  title: string | null;
  body: string | null;
  data: Record<string, unknown>;
};

export type Leader = { id: string; name: string; roleTitle: string | null; bio: string | null; photoUrl: string | null };

export type Service = {
  id: string;
  title: string;
  weekday: number;
  startTime: string;
  endTime: string | null;
  location: string | null;
  description: string | null;
  cover: KioskImage | null;
};

export type ItemSession = { weekday: number | null; startsOn: string | null; startTime: string; room: string | null };

export type KioskItem = {
  id: string;
  title: string;
  summary: string | null;
  description: string | null;
  startsAt: string | null;
  endsAt: string | null;
  location: string | null;
  enrollmentOpen: boolean;
  enrollmentUntil: string | null;
  limitedSpots: boolean;
  formSchema: FormSchema | null;
  showInStandby: boolean;
  theme: EventTheme;
  /** Capa opcional; sem ela o totem usa o card colorido do tema. */
  cover: KioskImage | null;
  sessions: ItemSession[];
};

export type LifeGroup = {
  id: string;
  name: string;
  neighborhood: string | null;
  address: string | null;
  weekday: number;
  startTime: string;
  audience: string | null;
  hostName: string | null;
};

export type Testimony = { id: string; title: string; personName: string | null; body: string | null };

export type QrLink = { id: string; label: string; kind: string; value: string; qrSvg: string };

export type PixOption = {
  id: string;
  label: string;
  description: string | null;
  keyType: string;
  keyValue: string;
  receiverName: string;
  qrSvg: string;
  copyPaste: string;
};

export type KioskModule =
  | (ModuleBase<"page"> & { sections: PageSection[] })
  | (ModuleBase<"people"> & { people: Leader[] })
  | (ModuleBase<"schedule"> & { services: Service[] })
  | (ModuleBase<"enrollable"> & { items: KioskItem[] })
  | (ModuleBase<"directory"> & { groups: LifeGroup[] })
  | ModuleBase<"form">
  | (ModuleBase<"qrcodes"> & { qrKind: QrKind; links: QrLink[]; pix: PixOption[] })
  | (ModuleBase<"media"> & { testimonies: Testimony[] });
