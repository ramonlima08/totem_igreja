import "server-only";

import { withDbContext } from "@/db/tenant";

import { composeKiosk } from "./compose";

export const kiosk = composeKiosk(withDbContext);

export type * from "./domain/snapshot";
export type { KioskSubmission } from "./domain/submission";
export { DEFAULT_CONTACT_FORM } from "./domain/default-forms";
