import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router";
import type { QuestionReviewDetail } from "@x02/shared";
import { getQuestionDetails, getQuestionDetailsForReview } from "../api/questions.ts";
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
  const [message, setMessage] = useState<string>("");

  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!questionId) return;

    async function loadQuestion(id: string) {
      try {
        const response = isReviewer
          ? await getQuestionDetailsForReview(id)
          : await getQuestionDetails(id);

        setQuestion(response.question);
        setStatus("ready");
      } catch (error) {
        setStatus("error");

        setMessage(
          error instanceof ApiError && error.status === 404
            ? "The question could not be found."
            : "Could not load question details. Please try again.",
        );
      }
    }

    loadQuestion(questionId);
  }, [questionId, isReviewer]);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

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

            {isReviewer && (
              <div
                role="group"
                aria-label="Review actions"
                className="flex gap-3"
              >
                <button type="button" disabled className="btn-danger">
                  Reject
                </button>

                {question.reviewStatus === "PENDING" && (
                  <Link
                    to={`/questions/${question.id}/edit`}
                    className="btn-secondary"
                  >
                    Edit
                  </Link>
                )}

                <button type="button" disabled className="btn-primary">
                  Approve
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
