import { eq } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import { users } from "@/db/schema";

import type { UserDirectory } from "../domain/ports";

export class DrizzleUserDirectory implements UserDirectory {
  constructor(private readonly run: RunInContext) {}

  findIdByEmail(email: string): Promise<string | null> {
    return this.run({ platform: true }, async (tx) => {
      const [user] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email.trim().toLowerCase()))
        .limit(1);
      return user?.id ?? null;
    });
  }
}
