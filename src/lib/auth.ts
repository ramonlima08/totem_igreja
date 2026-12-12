import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

import { db } from "@/db";
import * as schema from "@/db/schema";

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
  // nextCookies precisa ser o último plugin: grava cookies em server actions.
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
