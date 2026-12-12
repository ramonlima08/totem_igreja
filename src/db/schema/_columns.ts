import { sql } from "drizzle-orm";
import { timestamp, uuid } from "drizzle-orm/pg-core";

/** Chave primária uuid v7 (ordenada no tempo), gerada pelo Postgres 18. */
export const primaryId = () => uuid("id").primaryKey().default(sql`uuidv7()`);

const timestampTz = (name: string) => timestamp(name, { withTimezone: true });

/** created_at / updated_at. O updated_at também é mantido por trigger no banco. */
export const timestamps = {
  createdAt: timestampTz("created_at").defaultNow().notNull(),
  updatedAt: timestampTz("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
};

export { timestampTz };
