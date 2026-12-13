import type { ChurchScope } from "@/shared/kernel/church-scope";

import type { EnrollmentStatus, HistoryEvent, InboxFilter, InboxSource, RawSubmission, SubmissionStatus } from "./inbox";

/**
 * A RLS já limita o que cada um vê (responsável e administradores: tudo; editor: só os
 * módulos com can_view_inbox), então o repositório não repete essa regra nas consultas.
 */
export interface InboxRepository {
  /** Módulos que recebem envios do totem e que esta pessoa pode ver. */
  listSources(scope: ChurchScope, onlyPermitted: boolean): Promise<InboxSource[]>;
  list(scope: ChurchScope, filter: InboxFilter, limit: number, offset: number): Promise<{ rows: RawSubmission[]; total: number }>;
  get(scope: ChurchScope, id: string): Promise<{ submission: RawSubmission; history: HistoryEvent[] } | null>;
  /** Muda a situação e registra no histórico. false se não encontrou. */
  setStatus(scope: ChurchScope, id: string, status: SubmissionStatus): Promise<boolean>;
  setEnrollmentStatus(scope: ChurchScope, id: string, status: EnrollmentStatus): Promise<"ok" | "not_found" | "not_enrollment" | "full">;
  addNote(scope: ChurchScope, id: string, text: string): Promise<boolean>;
}
