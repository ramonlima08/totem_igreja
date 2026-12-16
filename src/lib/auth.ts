import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import * as schema from "@/db/schema";

/** Código do erro de login de conta desativada pela plataforma (lido na tela de login). */
export const ACCOUNT_DISABLED = "ACCOUNT_DISABLED";

async function isDisabled(userId: string): Promise<boolean> {
  // users não tem RLS (é do login).
  const [user] = await db
    .select({ disabledAt: schema.users.disabledAt })
    .from(schema.users)
    .where(eq(schema.users.id, userId))
    .limit(1);
  return Boolean(user?.disabledAt);
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    usePlural: true,
    schema,
  }),
  advanced: {
    database: { generateId: "uuid" },
  },
  emailAndPassword: {
    enabled: true,
    // Contas são criadas por convite do admin da igreja, não por cadastro aberto.
    disableSignUp: true,
    minPasswordLength: 8,
  },
  user: {
    additionalFields: {
      phone: { type: "string", required: false },
      isSuperAdmin: { type: "boolean", required: false, defaultValue: false, input: false },
    },
  },
  databaseHooks: {
    session: {
      create: {
        // Conta desativada na plataforma não abre sessão nova.
        before: async (session) => {
          if (await isDisabled(session.userId)) {
            throw new APIError("FORBIDDEN", { message: "Conta desativada.", code: ACCOUNT_DISABLED });
          }
        },
      },
    },
  },
  // nextCookies precisa ser o último plugin: grava cookies em server actions.
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
