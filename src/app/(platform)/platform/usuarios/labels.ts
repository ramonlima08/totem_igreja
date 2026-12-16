import type { MemberRole } from "@/modules/users/domain/user";
import { CHURCH_ROLE_LABEL } from "@/shared/kernel/church-access";

export const ROLE_OPTIONS: { value: MemberRole; label: string }[] = [
  { value: "owner", label: CHURCH_ROLE_LABEL.owner },
  { value: "admin", label: CHURCH_ROLE_LABEL.admin },
  { value: "editor", label: CHURCH_ROLE_LABEL.editor },
];

export const ROLE_TONE: Record<MemberRole, string> = {
  owner: "bg-accent-100 text-accent-900",
  admin: "bg-brand-50 text-brand-700",
  editor: "bg-surface text-ink/80",
};

const DATE_FORMAT = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" });
export const formatDate = (date: Date) => DATE_FORMAT.format(date);
