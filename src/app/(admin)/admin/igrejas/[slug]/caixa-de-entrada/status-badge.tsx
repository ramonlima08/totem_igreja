import { ENROLLMENT_LABEL, STATUS_LABEL, type EnrollmentStatus, type SubmissionStatus } from "@/modules/inbox/domain/inbox";

const STATUS_TONE: Record<SubmissionStatus, string> = {
  new: "bg-accent-100 text-accent-900",
  in_progress: "bg-brand-50 text-brand-700",
  done: "bg-[#ecf7f1] text-[#23805b]",
  archived: "bg-surface text-muted",
};

const ENROLLMENT_TONE: Record<EnrollmentStatus, string> = {
  confirmed: "bg-[#ecf7f1] text-[#23805b]",
  waitlist: "bg-accent-50 text-accent-800",
  cancelled: "bg-red-50 text-red-700",
};

export function StatusBadge({ status }: { status: SubmissionStatus }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function EnrollmentBadge({ status }: { status: EnrollmentStatus }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${ENROLLMENT_TONE[status]}`}>{ENROLLMENT_LABEL[status]}</span>;
}
