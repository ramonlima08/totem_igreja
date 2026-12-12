import { asc, eq } from "drizzle-orm";

import type { RunInContext } from "@/db/context";
import { plans } from "@/db/schema";

import type { PlanRepository } from "../domain/ports";
import type { Plan } from "../domain/tenant";

export class DrizzlePlanRepository implements PlanRepository {
  constructor(private readonly run: RunInContext) {}

  listAll(): Promise<Plan[]> {
    return this.run({ platform: true }, (tx) =>
      tx
        .select({ id: plans.id, code: plans.code, name: plans.name, maxDevices: plans.maxDevices })
        .from(plans)
        .orderBy(asc(plans.monthlyPrice), asc(plans.maxDevices), asc(plans.name)),
    );
  }

  exists(planId: string): Promise<boolean> {
    return this.run({ platform: true }, async (tx) => {
      const rows = await tx.select({ id: plans.id }).from(plans).where(eq(plans.id, planId)).limit(1);
      return rows.length > 0;
    });
  }
}
