import type { QuestionReviewDetail } from "@x02/shared";
import {
  statusStyles,
  statusLabels,
  answerTypeLabels,
} from "../utils/utils.ts";

type QuestionDetailsProps = {
  question: QuestionReviewDetail;
  isReviewer: boolean;
};

function formatDate(value?: string | null): string {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function QuestionDetails({
  question,
  isReviewer,
}: QuestionDetailsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
      <div className="md:col-span-2">
        {/* Question */}
        <h2 className="eyebrow mb-1">Question</h2>

        <div className="rounded-control bg-surface border border-line p-4 mb-4">
          {question.content.text}
        </div>

        {/* Short answer */}
        {question.answerType === "SHORT_ANSWER" && (
          <>
            <h2 className="eyebrow mb-1">Correct answer</h2>

            <div className="rounded-control bg-success-soft border border-success-line text-success-fg p-4">
              <p>{question.answerKey.acceptedAnswers[0]}</p>

              {question.answerKey.acceptedAnswers.length > 1 && (
                <p className="mt-2 text-sm">
                  Also accepted:{" "}
                  {question.answerKey.acceptedAnswers.slice(1).join(", ")}
                </p>
              )}
            </div>
          </>
        )}

        {/* Multiple choice */}
        {question.answerType === "MULTIPLE_CHOICE" && (
          <>
            <h2 className="eyebrow mb-1">Answer options</h2>

            <ul className="flex flex-col gap-2">
              {question.content.options.map((option) => {
                const isCorrect =
                  question.answerKey.correctOptionIds.includes(option.id);

                return (
                  <li
                    key={option.id}
                    className={`rounded-control border px-4 py-3 flex justify-between ${
                      isCorrect
                        ? "bg-success-soft border-success-line text-success-fg"
                        : "bg-surface border-line"
                    }`}
                  >
                    <div className="flex gap-4">
                      <span
                        className={
                          isCorrect
                            ? "text-success-fg font-bold"
                            : "text-fg-muted font-bold"
                        }
                      >
                        {option.id.toUpperCase()}
                      </span>

                      <span>{option.text}</span>
                    </div>

                    {isCorrect && (
                      <span className="font-bold">
                        <span aria-hidden="true">✓ </span>
                        Correct
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      {/* Question information */}
      <dl className="md:col-span-1 rounded-control bg-surface border border-line p-5">
        <div className="mb-4">
          <dt className="eyebrow mb-1">Status</dt>

          <dd className={`badge ${statusStyles[question.reviewStatus]}`}>
            {statusLabels[question.reviewStatus]}
          </dd>
        </div>

        <div className="mb-4">
          <dt className="eyebrow">Category</dt>
          <dd>{question.category}</dd>
        </div>

        <div className="mb-4">
          <dt className="eyebrow">Answer type</dt>
          <dd>{answerTypeLabels[question.answerType]}</dd>
        </div>

        {isReviewer && (
          <div className="mb-4">
            <dt className="eyebrow">Submitted by</dt>
            <dd>{question.author.username}</dd>
          </div>
        )}

        <div>
          <dt className="eyebrow">Submitted on</dt>
          <dd>
            <time dateTime={question.createdAt}>
              {formatDate(question.createdAt)}
            </time>
          </dd>
        </div>

        {/* Additional review metadata */}
        {isReviewer && (
          <div className="mt-6 pt-5 border-t border-line">
            <dt className="eyebrow mb-3">Review metadata</dt>

            <div className="mb-4">
              <dt className="eyebrow">Edited on</dt>
              <dd>
                {question.editedAt ? (
                  <time dateTime={question.editedAt}>
                    {formatDate(question.editedAt)}
                  </time>
                ) : (
                  "—"
                )}
              </dd>
            </div>

            <div className="mb-4">
              <dt className="eyebrow">Edited by</dt>
              <dd>{question.editedBy?.username ?? "—"}</dd>
            </div>

            <div className="mb-4">
              <dt className="eyebrow">Reviewed on</dt>
              <dd>
                {question.reviewedAt ? (
                  <time dateTime={question.reviewedAt}>
                    {formatDate(question.reviewedAt)}
                  </time>
                ) : (
                  "—"
                )}
              </dd>
            </div>

            <div className="mb-4">
              <dt className="eyebrow">Reviewed by</dt>
              <dd>{question.reviewedBy?.username ?? "—"}</dd>
            </div>

            <div className="mb-4">
              <dt className="eyebrow">Review feedback</dt>
              <dd>{question.reviewFeedback ?? "—"}</dd>
            </div>

            <div className="mb-4">
              <dt className="eyebrow">Flagged on</dt>
              <dd>
                {question.flaggedAt ? (
                  <time dateTime={question.flaggedAt}>
                    {formatDate(question.flaggedAt)}
                  </time>
                ) : (
                  "—"
                )}
              </dd>
            </div>

            <div>
              <dt className="eyebrow">Flag reason</dt>
              <dd>{question.flaggedReason ?? "—"}</dd>
            </div>
          </div>
        )}
      </dl>
    </div>
  );
}
