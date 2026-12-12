import type { ChurchAccess } from "@/shared/kernel/church-access";

import type { MyTenant, NewTenantRecord, Plan, TenantSummary } from "./tenant";

/** Quem está executando a ação (vem da sessão, nunca do formulário). */
export type Actor = {
  userId: string;
  isSuperAdmin: boolean;
};

export interface TenantRepository {
  listAll(actor: Actor): Promise<TenantSummary[]>;
  listForMember(userId: string): Promise<MyTenant[]>;
  slugExists(slug: string): Promise<boolean>;
  /** Igreja ativa pelo slug e o papel do ator nela; null se não existe ou ele não faz parte. */
  findAccess(slug: string, actor: Actor): Promise<ChurchAccess | null>;
  /** Grava igreja, dono e módulos padrão numa transação. Lança SlugTakenError se o slug já existir. */
  create(record: NewTenantRecord, actor: Actor): Promise<{ id: string }>;
}

export interface PlanRepository {
  listAll(): Promise<Plan[]>;
  exists(planId: string): Promise<boolean>;
}

export interface UserDirectory {
  findIdByEmail(email: string): Promise<string | null>;
}

export interface PasswordHasher {
  hash(plain: string): Promise<string>;
}

/** Corrida: outro cadastro pegou o mesmo slug entre a checagem e a gravação. */
export class SlugTakenError extends Error {
  constructor(slug: string) {
    super(`Slug já em uso: ${slug}`);
    this.name = "SlugTakenError";
  }
}
