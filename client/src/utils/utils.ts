import type { QuestionReviewStatus, QuestionDetail } from "@x02/shared";

export function scorePercent(score: number, total: number): number {
  if (!total) return 0;
  return Math.round((score / total) * 100);
}

export const statusLabels: Record<QuestionReviewStatus, string> = {
  DRAFT: "Draft",
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  FLAGGED: "Flagged",
};

export const statusStyles: Record<QuestionReviewStatus, string> = {
  DRAFT: "bg-surface border-line text-fg-muted",
  PENDING: "bg-warning-soft border-warning-line text-warning-fg",
  APPROVED: "bg-success-soft border-success-line text-success-fg",
  REJECTED: "bg-danger-soft border-danger-line text-danger-fg",
  FLAGGED: "bg-danger-soft border-danger-line text-danger-fg",
};

export const answerTypeLabels: Record<QuestionDetail["answerType"], string> = {
  MULTIPLE_CHOICE: "Multiple choice",
  SHORT_ANSWER: "Short answer",
  ESSAY: "essay",
};
