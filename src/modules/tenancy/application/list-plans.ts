import type { PlanRepository } from "../domain/ports";
import type { Plan } from "../domain/tenant";

export function makeListPlans({ plans }: { plans: PlanRepository }) {
  return function listPlans(): Promise<Plan[]> {
    return plans.listAll();
  };
}
