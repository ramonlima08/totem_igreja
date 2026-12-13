import type { ChurchScope } from "@/shared/kernel/church-scope";

import type { Member, MemberRole, ModulePermission, TeamModule } from "./team";

export interface TeamRepository {
  list(scope: ChurchScope): Promise<Member[]>;
  find(scope: ChurchScope, userId: string): Promise<Member | null>;
  listModules(scope: ChurchScope): Promise<TeamModule[]>;
  findUserIdByEmail(email: string): Promise<string | null>;
  /** Cria a conta (login por e-mail e senha) e devolve o id. */
  createUser(scope: ChurchScope, user: { name: string; email: string; passwordHash: string }): Promise<string>;
  /** false se a pessoa já é da equipe. */
  addMember(scope: ChurchScope, userId: string, role: MemberRole): Promise<boolean>;
  updateRole(scope: ChurchScope, userId: string, role: MemberRole): Promise<void>;
  /** Tira da equipe (as permissões por módulo saem junto). A conta continua existindo. */
  removeMember(scope: ChurchScope, userId: string): Promise<void>;
  /** Substitui as permissões do editor pelas informadas (só módulos da igreja). */
  replacePermissions(scope: ChurchScope, userId: string, permissions: ModulePermission[]): Promise<void>;
}

export interface Credentials {
  /** Senha provisória legível, para a pessoa trocar no primeiro acesso. */
  generatePassword(): string;
  hash(plain: string): Promise<string>;
}
