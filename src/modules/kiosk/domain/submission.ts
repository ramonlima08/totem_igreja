import type { FormSchema } from "@/shared/kernel/module-types";

export type SubmissionKind = "visitor" | "prayer" | "enrollment" | "volunteer" | "contact";

/** O que o totem envia ao tocar em "Enviar". O id é gerado no aparelho. */
export type KioskSubmission = {
  id: string;
  moduleId: string;
  itemId?: string;
  lifeGroupId?: string;
  data: Record<string, string>;
  clientCreatedAt: string;
};

export type SubmissionRecord = {
  id: string;
  tenantId: string;
  tenantModuleId: string;
  kind: SubmissionKind;
  itemId: string | null;
  lifeGroupId: string | null;
  enrollmentStatus: "confirmed" | null;
  isAnonymous: boolean;
  data: Record<string, string>;
  clientCreatedAt: Date;
};

/** Campos obrigatórios do formulário que vieram vazios. */
export function missingRequiredFields(schema: FormSchema | null, data: Record<string, string>): string[] {
  if (!schema) return [];
  return schema.fields.filter((field) => field.required && !data[field.name]?.trim()).map((field) => field.label);
}
