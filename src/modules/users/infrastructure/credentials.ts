import { randomInt } from "node:crypto";

import { hashPassword } from "better-auth/crypto";

import type { Credentials } from "../domain/ports";

// Sem caracteres que se confundem ao ditar ou digitar (0/O, 1/l/I).
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";

export class BetterAuthCredentials implements Credentials {
  generatePassword(): string {
    const pick = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
    return `${pick()}-${pick()}-${pick()}`;
  }

  /** Mesmo algoritmo do login do Better Auth, para a senha funcionar no sign-in. */
  hash(plain: string): Promise<string> {
    return hashPassword(plain);
  }
}
