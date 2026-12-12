import { hashPassword } from "better-auth/crypto";

import type { PasswordHasher } from "../domain/ports";

/** Mesmo algoritmo do login do Better Auth (scrypt), para a senha funcionar no sign-in. */
export class BetterAuthPasswordHasher implements PasswordHasher {
  hash(plain: string): Promise<string> {
    return hashPassword(plain);
  }
}
