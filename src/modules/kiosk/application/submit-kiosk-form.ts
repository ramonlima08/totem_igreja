import { domainError, type DomainError } from "@/shared/kernel/errors";
import type { ModuleTypeKey } from "@/shared/kernel/module-types";
import { err, ok, type Result } from "@/shared/kernel/result";

import { DEFAULT_CONTACT_FORM } from "../domain/default-forms";
import type { KioskReader, SubmissionWriter } from "../domain/ports";
import { missingRequiredFields, type KioskSubmission, type SubmissionKind } from "../domain/submission";

const MAX_VALUE_LENGTH = 2000;

const DEFAULT_KIND: Partial<Record<ModuleTypeKey, SubmissionKind>> = {
  form: "visitor",
  enrollable: "enrollment",
  directory: "contact",
};

const Errors = {
  notFound: () => domainError("not_found", "Este formulário não está mais disponível."),
  missing: (labels: string[]) => domainError("missing_fields", `Preencha: ${labels.join(", ")}.`),
  full: () => domainError("full", "As vagas acabaram. Fale com a recepção para entrar na lista de espera."),
  closed: () => domainError("closed", "As inscrições para este item foram encerradas."),
};

/** Recebe um envio do totem (visitante, oração, inscrição…). Reenvio do mesmo id não duplica. */
export function makeSubmitKioskForm({ reader, writer }: { reader: KioskReader; writer: SubmissionWriter }) {
  return async function submitKioskForm(
    tenantId: string,
    submission: KioskSubmission,
  ): Promise<Result<{ received: true }, DomainError>> {
    const target = await reader.findSubmissionTarget(tenantId, submission.moduleId, submission.itemId);
    if (!target) return err(Errors.notFound());

    const schema = target.itemFormSchema ?? target.formSchema ?? DEFAULT_CONTACT_FORM;
    const data = Object.fromEntries(
      schema.fields.map((field) => [field.name, (submission.data[field.name] ?? "").trim().slice(0, MAX_VALUE_LENGTH)]),
    );
    const missing = missingRequiredFields(schema, data);
    if (missing.length > 0) return err(Errors.missing(missing));

    const kind = target.submissionKind ?? DEFAULT_KIND[target.moduleType] ?? "contact";
    const isEnrollment = kind === "enrollment";
    if (isEnrollment && !submission.itemId) return err(Errors.notFound());

    const outcome = await writer.insert({
      id: submission.id,
      tenantId,
      tenantModuleId: submission.moduleId,
      kind,
      itemId: submission.itemId ?? null,
      lifeGroupId: submission.lifeGroupId ?? null,
      enrollmentStatus: isEnrollment ? "confirmed" : null,
      isAnonymous: kind === "prayer" && !data.nome,
      data,
      clientCreatedAt: new Date(submission.clientCreatedAt),
    });

    if (outcome === "full") return err(Errors.full());
    if (outcome === "closed") return err(Errors.closed());
    return ok({ received: true });
  };
}
