"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { requireSuperAdmin } from "@/lib/session";
import { tenancy } from "@/modules/tenancy";

export type NewTenantFields = "name" | "slug" | "planId" | "legalName" | "cnpj" | "ownerEmail" | "ownerName" | "ownerPassword";

export type CreateTenantState = {
  errors?: Partial<Record<NewTenantFields, string>>;
  formError?: string;
  values?: Partial<Record<NewTenantFields, string>>;
};

const optionalText = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .optional();

const newTenantSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da igreja.").max(120, "Nome muito longo."),
  slug: z.string().trim().toLowerCase().min(1, "Informe o endereço."),
  planId: z.uuid("Escolha um plano."),
  legalName: optionalText,
  cnpj: optionalText.refine(
    (value) => !value || value.replace(/\D/g, "").length === 14,
    "O CNPJ precisa ter 14 números.",
  ),
  ownerEmail: z.email("Informe um e-mail válido.").trim().toLowerCase(),
  ownerName: optionalText,
  ownerPassword: z.string().optional(),
});

export async function createTenantAction(
  _previous: CreateTenantState,
  formData: FormData,
): Promise<CreateTenantState> {
  const user = await requireSuperAdmin();

  const raw = Object.fromEntries(
    newTenantSchema.keyof().options.map((field) => [field, String(formData.get(field) ?? "")]),
  ) as Record<NewTenantFields, string>;
  // A senha nunca volta para o navegador junto com os valores do formulário.
  const values: CreateTenantState["values"] = { ...raw, ownerPassword: undefined };

  const parsed = newTenantSchema.safeParse(raw);
  if (!parsed.success) {
    const errors: CreateTenantState["errors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as NewTenantFields;
      errors[field] ??= issue.message;
    }
    return { errors, values };
  }

  const { cnpj, ...input } = parsed.data;
  const result = await tenancy.createTenant(
    { ...input, cnpj: cnpj?.replace(/\D/g, "") },
    { userId: user.id, isSuperAdmin: user.isSuperAdmin },
  );

  if (!result.ok) {
    const { field, message } = result.error;
    return field ? { errors: { [field]: message }, values } : { formError: message, values };
  }

  redirect(`/platform/igrejas?criada=${result.value.slug}`);
}
