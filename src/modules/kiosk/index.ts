import "server-only";

import { withDbContext } from "@/db/tenant";
import { mediaUrl } from "@/modules/media";

import { composeKiosk } from "./compose";

export const kiosk = composeKiosk(withDbContext, mediaUrl);

export type * from "./domain/snapshot";
export type { KioskSubmission } from "./domain/submission";
export { DEFAULT_CONTACT_FORM } from "./domain/default-forms";
