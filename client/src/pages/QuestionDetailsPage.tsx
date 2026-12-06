import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router";
import type { QuestionReviewDetail } from "@x02/shared";
import {
  getQuestionDetails,
  getQuestionDetailsForReview,
  submitQuestionReview,
} from "../api/questions.ts";
import { ApiError } from "../api/client.ts";
import { useAuth } from "../auth/useAuth.ts";
import QuestionDetails from "../components/QuestionDetails.tsx";

type Status = "loading" | "error" | "ready";

export default function QuestionDetailsPage() {
  const { questionId } = useParams<{ questionId: string }>();
  const { user } = useAuth();

  const isReviewer =
    user?.role === "ADMIN" || user?.role === "QUESTION_MANAGER";

  const [question, setQuestion] = useState<QuestionReviewDetail>();
  const [status, setStatus] = useState<Status>("loading");
  const [message, setMessage] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!questionId) return;

    let ignore = false;

    async function loadQuestion(id: string) {
      try {
        const response = isReviewer
          ? await getQuestionDetailsForReview(id)
          : await getQuestionDetails(id);

        if (ignore) return;

        setQuestion(response.question);
        setStatus("ready");
      } catch (error) {
        if (ignore) return;

        setStatus("error");
        setMessage(
          error instanceof ApiError && error.status === 404
            ? "The question could not be found."
            : "Could not load question details. Please try again.",
        );
      }
    }

    loadQuestion(questionId);

    return () => {
      ignore = true;
    };
  }, [questionId, isReviewer]);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  async function handleReview(decision: "APPROVED" | "REJECTED") {
    if (!question || !questionId || isSubmitting) return;

    const trimmedFeedback = feedback.trim();

    if (decision === "REJECTED" && !trimmedFeedback) {
      setReviewError("Feedback is required when rejecting a question.");
      return;
    }

    setIsSubmitting(true);
    setReviewError("");

    try {
      const response = await submitQuestionReview(questionId, {
        decision,
        ...(trimmedFeedback ? { feedback: trimmedFeedback } : {}),
      });

      setQuestion(response.question);
      setFeedback("");
      setShowRejectForm(false);
    } catch (error) {
      setReviewError(
        error instanceof ApiError
          ? error.message
          : "Couldn't reach the server. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section>
      <h1
        className="text-xl outline-none mb-6"
        ref={headingRef}
        tabIndex={-1}
      >
        Question details
      </h1>

      {status === "loading" && (
        <p role="status">Loading question details...</p>
      )}

      {status === "error" && <p role="alert">{message}</p>}

      {status === "ready" && question && (
        <>
          <QuestionDetails
            question={question}
            isReviewer={isReviewer}
          />

          <div className="flex flex-col-reverse items-start md:flex-row md:items-center md:justify-between gap-4 mt-8">
            <Link to="/questions" className="btn-secondary">
              Back to questions
            </Link>

            {isReviewer && question.reviewStatus === "PENDING" && (
              <div
                role="group"
                aria-label="Review actions"
                className="flex flex-col items-start gap-4"
              >
                {showRejectForm && (
                  <div className="w-full space-y-2">
                    <label htmlFor="reviewFeedback" className="label">
                      Rejection feedback
                    </label>

                    <textarea
                      id="reviewFeedback"
                      className="field min-h-24"
                      rows={4}
                      maxLength={2000}
                      value={feedback}
                      onChange={(event) => {
                        setFeedback(event.target.value);
                        setReviewError("");
                      }}
                      disabled={isSubmitting}
                      aria-describedby={
                        reviewError ? "reviewError" : undefined
                      }
                    />

                    <p className="text-sm text-fg-muted">
                      Explain why this question was rejected.
                    </p>
                  </div>
                )}

                {reviewError && (
                  <p
                    id="reviewError"
                    role="alert"
                    className="field-error"
                  >
                    {reviewError}
                  </p>
                )}

                <div className="flex flex-wrap gap-3">
                  {!showRejectForm ? (
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => setShowRejectForm(true)}
                      disabled={isSubmitting}
                    >
                      Reject
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleReview("REJECTED")}
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? "Submitting..." : "Confirm rejection"}
                      </button>

                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          setShowRejectForm(false);
                          setFeedback("");
                          setReviewError("");
                        }}
                        disabled={isSubmitting}
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  <Link
                    to={`/questions/${question.id}/edit`}
                    className="btn-secondary"
                  >
                    Edit
                  </Link>

                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => handleReview("APPROVED")}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Submitting..." : "Approve"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
