import type { RunInContext } from "@/db/context";

import { makeAddMembership } from "./application/add-membership";
import { makeChangeMembershipRole } from "./application/change-membership-role";
import { makeCreateUser } from "./application/create-user";
import { makeDeleteUser } from "./application/delete-user";
import { makeGetUser } from "./application/get-user";
import { makeListTenantOptions } from "./application/list-tenant-options";
import { makeListUsers } from "./application/list-users";
import { makeRemoveMembership } from "./application/remove-membership";
import { makeResetPassword } from "./application/reset-password";
import { makeSetSuperAdmin } from "./application/set-super-admin";
import { makeSetUserDisabled } from "./application/set-user-disabled";
import { makeUpdateUser } from "./application/update-user";
import { BetterAuthCredentials } from "./infrastructure/credentials";
import { DrizzleUserAdminRepository } from "./infrastructure/drizzle-user-admin-repository";

/** Gestão de usuários da plataforma (contas, super admin e vínculos com igrejas). */
export function composeUsers(run: RunInContext) {
  const deps = { users: new DrizzleUserAdminRepository(run), credentials: new BetterAuthCredentials() };
  return {
    listUsers: makeListUsers(deps),
    getUser: makeGetUser(deps),
    listTenantOptions: makeListTenantOptions(deps),
    createUser: makeCreateUser(deps),
    updateUser: makeUpdateUser(deps),
    setSuperAdmin: makeSetSuperAdmin(deps),
    setUserDisabled: makeSetUserDisabled(deps),
    resetPassword: makeResetPassword(deps),
    deleteUser: makeDeleteUser(deps),
    addMembership: makeAddMembership(deps),
    changeMembershipRole: makeChangeMembershipRole(deps),
    removeMembership: makeRemoveMembership(deps),
  };
}
