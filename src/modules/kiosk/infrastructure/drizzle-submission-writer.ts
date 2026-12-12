import type { RunInContext } from "@/db/context";
import { PG_UNIQUE_VIOLATION, pgErrorCode } from "@/db/errors";
import { submissions } from "@/db/schema";

import type { SubmissionWriter, WriteOutcome } from "../domain/ports";
import type { SubmissionRecord } from "../domain/submission";

/** SQLSTATE dos triggers de inscrição (migration 0008). */
const SPOTS_FULL = "TI001";
const ENROLLMENT_CLOSED = "TI002";

export class DrizzleSubmissionWriter implements SubmissionWriter {
  constructor(private readonly run: RunInContext) {}

  async insert(record: SubmissionRecord): Promise<WriteOutcome> {
    try {
      // Contexto da igreja, sem usuário: o totem grava mas não lê inscrições (RLS),
      // por isso sem RETURNING e sem ON CONFLICT.
      await this.run({ tenantId: record.tenantId }, (tx) => tx.insert(submissions).values(record));
      return "created";
    } catch (error) {
      switch (pgErrorCode(error)) {
        case PG_UNIQUE_VIOLATION:
          return "duplicate";
        case SPOTS_FULL:
          return "full";
        case ENROLLMENT_CLOSED:
          return "closed";
        default:
          throw error;
      }
    }
  }
}
