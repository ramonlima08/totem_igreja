import "server-only";

import { withDbContext } from "@/db/tenant";

import { composeInbox } from "./compose";

// Composition root da caixa de entrada.
export const inbox = composeInbox(withDbContext);

export type { InboxPage } from "./application/inbox-use-cases";
export type { InboxDetail, InboxEntry, InboxFilter, InboxSource, StatusFilter } from "./domain/inbox";
