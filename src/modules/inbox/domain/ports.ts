import type { ChurchScope } from "@/shared/kernel/church-scope";

import type { EnrollmentStatus, HistoryEvent, InboxFilter, InboxSource, RawSubmission, SubmissionStatus } from "./inbox";

/**
 * A RLS limita o que cada um vê (responsável e administradores: tudo; editor: só os
 * módulos com can_view_inbox). Os casos de uso repetem a regra do editor (restrictTo),
 * para valer também onde a RLS não se aplica (ex.: usuário dono do banco no ambiente local).
 */
export interface InboxRepository {
  /** Módulos que recebem envios do totem e que esta pessoa pode ver. */
  listSources(scope: ChurchScope, onlyPermitted: boolean): Promise<InboxSource[]>;
  /** restrictTo: só estes módulos (editor); null = todos os que a RLS deixar ver. */
  list(
    scope: ChurchScope,
    filter: InboxFilter,
    restrictTo: string[] | null,
    limit: number,
    offset: number,
  ): Promise<{ rows: RawSubmission[]; total: number }>;
  get(scope: ChurchScope, id: string): Promise<{ submission: RawSubmission; history: HistoryEvent[] } | null>;
  /** Muda a situação e registra no histórico. false se não encontrou. */
  setStatus(scope: ChurchScope, id: string, status: SubmissionStatus): Promise<boolean>;
  setEnrollmentStatus(scope: ChurchScope, id: string, status: EnrollmentStatus): Promise<"ok" | "not_found" | "not_enrollment" | "full">;
  addNote(scope: ChurchScope, id: string, text: string): Promise<boolean>;
}
