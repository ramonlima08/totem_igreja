import type { RunInContext } from "@/db/context";

import {
  makeAddInboxNote,
  makeCountNewInbox,
  makeExportInbox,
  makeGetInboxEntry,
  makeListInbox,
  makeSetEnrollmentStatus,
  makeSetSubmissionStatus,
} from "./application/inbox-use-cases";
import { DrizzleInboxRepository } from "./infrastructure/drizzle-inbox-repository";

/** Casos de uso da caixa de entrada (o que chega do totem). */
export function composeInbox(run: RunInContext) {
  const inbox = new DrizzleInboxRepository(run);
  return {
    listInbox: makeListInbox({ inbox }),
    getInboxEntry: makeGetInboxEntry({ inbox }),
    setSubmissionStatus: makeSetSubmissionStatus({ inbox }),
    setEnrollmentStatus: makeSetEnrollmentStatus({ inbox }),
    addInboxNote: makeAddInboxNote({ inbox }),
    exportInbox: makeExportInbox({ inbox }),
    countNewInbox: makeCountNewInbox({ inbox }),
  };
}
