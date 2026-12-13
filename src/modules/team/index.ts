import "server-only";

import { withDbContext } from "@/db/tenant";

import { composeTeam } from "./compose";

// Composition root da equipe.
export const team = composeTeam(withDbContext);

export type { AddMemberResult, MemberPermissionsBoard, TeamBoard } from "./application/team-use-cases";
export type { Member, ModulePermission, TeamModule } from "./domain/team";
