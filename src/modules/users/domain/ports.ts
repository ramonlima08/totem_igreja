import type { ManagedUser, MemberRole, TenantOption } from "./user";

/** Quem está executando a ação (vem da sessão, nunca do formulário). */
export type Actor = { userId: string; isSuperAdmin: boolean };

export type NewUserRecord = {
  name: string;
  email: string;
  passwordHash: string;
  isSuperAdmin: boolean;
  membership: { tenantId: string; role: MemberRole } | null;
};

/** Usuários da plataforma (contas do login e vínculos com igrejas), sempre em modo plataforma. */
export interface UserAdminRepository {
  list(actor: Actor, search: string | null): Promise<ManagedUser[]>;
  find(actor: Actor, userId: string): Promise<ManagedUser | null>;
  emailTaken(actor: Actor, email: string, exceptUserId?: string): Promise<boolean>;
  /** Grava conta, login por senha e o vínculo opcional numa transação. Devolve o id. */
  create(actor: Actor, record: NewUserRecord): Promise<string>;
  updateProfile(actor: Actor, userId: string, profile: { name: string; email: string }): Promise<void>;
  setSuperAdmin(actor: Actor, userId: string, value: boolean): Promise<void>;
  /** Super admins ativos (não desativados). */
  countActiveSuperAdmins(actor: Actor): Promise<number>;
  /** Desativar também encerra as sessões abertas. */
  setDisabled(actor: Actor, userId: string, disabled: boolean): Promise<void>;
  /** Troca a senha do login por e-mail (cria o login se não houver) e encerra as sessões. */
  setPassword(actor: Actor, userId: string, passwordHash: string): Promise<void>;
  /** Apaga a conta; sessões, logins e vínculos saem junto. */
  delete(actor: Actor, userId: string): Promise<void>;

  listTenants(actor: Actor): Promise<TenantOption[]>;
  findTenant(actor: Actor, tenantId: string): Promise<TenantOption | null>;
  countOwners(actor: Actor, tenantId: string): Promise<number>;
  /** false se o usuário já faz parte da igreja. */
  addMembership(actor: Actor, userId: string, tenantId: string, role: MemberRole): Promise<boolean>;
  /** Fora do papel de editor as permissões por módulo deixam de valer e são apagadas. */
  changeMembershipRole(actor: Actor, userId: string, tenantId: string, role: MemberRole): Promise<void>;
  removeMembership(actor: Actor, userId: string, tenantId: string): Promise<void>;
}

export interface Credentials {
  /** Senha provisória legível, para a pessoa trocar no primeiro acesso. */
  generatePassword(): string;
  hash(plain: string): Promise<string>;
}
