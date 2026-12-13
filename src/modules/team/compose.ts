import type { RunInContext } from "@/db/context";

import {
  makeAddMember,
  makeChangeRole,
  makeGetMemberPermissions,
  makeListTeam,
  makeRemoveMember,
  makeSavePermissions,
} from "./application/team-use-cases";
import { BetterAuthCredentials } from "./infrastructure/credentials";
import { DrizzleTeamRepository } from "./infrastructure/drizzle-team-repository";

/** Casos de uso da equipe da igreja (membros, papéis e permissões por módulo). */
export function composeTeam(run: RunInContext) {
  const deps = { team: new DrizzleTeamRepository(run), credentials: new BetterAuthCredentials() };
  return {
    listTeam: makeListTeam(deps),
    addMember: makeAddMember(deps),
    changeRole: makeChangeRole(deps),
    removeMember: makeRemoveMember(deps),
    getMemberPermissions: makeGetMemberPermissions(deps),
    savePermissions: makeSavePermissions(deps),
  };
}
