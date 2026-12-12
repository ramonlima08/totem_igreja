import { err, ok, type Result } from "@/shared/kernel/result";
import type { DomainError } from "@/shared/kernel/errors";

import { DEFAULT_MODULES } from "../domain/default-modules";
import { TenancyErrors } from "../domain/errors";
import { MIN_PASSWORD_LENGTH } from "../domain/password-policy";
import {
  SlugTakenError,
  type Actor,
  type PasswordHasher,
  type PlanRepository,
  type TenantRepository,
  type UserDirectory,
} from "../domain/ports";
import { isValidSlug } from "../domain/slug";
import type { OwnerRecord } from "../domain/tenant";

export type CreateTenantInput = {
  name: string;
  slug: string;
  planId: string;
  legalName?: string;
  cnpj?: string;
  ownerEmail: string;
  /** Obrigatórios só quando o e-mail ainda não tem conta. */
  ownerName?: string;
  ownerPassword?: string;
};

type Deps = {
  tenants: TenantRepository;
  plans: PlanRepository;
  users: UserDirectory;
  hasher: PasswordHasher;
};

/**
 * Cadastra uma igreja com o dono e o menu padrão do totem. Se o e-mail do dono
 * já tem conta, ele vira dono da nova igreja; senão, a conta é criada.
 */
export function makeCreateTenant({ tenants, plans, users, hasher }: Deps) {
  return async function createTenant(
    input: CreateTenantInput,
    actor: Actor,
  ): Promise<Result<{ id: string; slug: string }, DomainError>> {
    if (!actor.isSuperAdmin) return err(TenancyErrors.forbidden());
    if (!isValidSlug(input.slug)) return err(TenancyErrors.invalidSlug());
    if (await tenants.slugExists(input.slug)) return err(TenancyErrors.slugTaken());
    if (!(await plans.exists(input.planId))) return err(TenancyErrors.planNotFound());

    const owner = await resolveOwner(input);
    if (!owner.ok) return owner;

    try {
      const { id } = await tenants.create(
        {
          name: input.name,
          slug: input.slug,
          planId: input.planId,
          legalName: input.legalName || null,
          cnpj: input.cnpj || null,
          owner: owner.value,
          modules: DEFAULT_MODULES,
        },
        actor,
      );
      return ok({ id, slug: input.slug });
    } catch (error) {
      if (error instanceof SlugTakenError) return err(TenancyErrors.slugTaken());
      throw error;
    }
  };

  async function resolveOwner(input: CreateTenantInput): Promise<Result<OwnerRecord, DomainError>> {
    const email = input.ownerEmail.trim().toLowerCase();
    const existingId = await users.findIdByEmail(email);
    if (existingId) return ok({ kind: "existing", userId: existingId });

    const name = input.ownerName?.trim();
    if (!name) return err(TenancyErrors.ownerNameRequired());
    const password = input.ownerPassword ?? "";
    if (password.length < MIN_PASSWORD_LENGTH) return err(TenancyErrors.weakPassword());

    return ok({ kind: "new", name, email, passwordHash: await hasher.hash(password) });
  }
}

export type CreateTenant = ReturnType<typeof makeCreateTenant>;
