import { useEffect, useState, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router";
import type { GetExamResponse, ExamQuestion } from "@x02/shared";
import { getExam, submitExam } from "../api/exams";
import { ApiError } from "../api/client";

type Status = "loading" | "error" | "ready";

function isAnswered(question: ExamQuestion): boolean {
  return (
    (question.answer?.optionIds?.length ?? 0) > 0 ||
    (question.answer?.text?.trim() ?? "") !== ""
  );
}

export default function ExamReviewPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState<GetExamResponse>();
  const [status, setStatus] = useState<Status>("loading");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!attemptId) return;

    async function loadAttempt(id: string) {
      setMessage("");
      setStatus("loading");

      try {
        const response = await getExam(id);

        if (response.finished) {
          navigate(`/exams/${id}/result`, { replace: true });
          return;
        }

        setAttempt(response);
        setStatus("ready");
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof ApiError && error.status === 404
            ? "The exam could not be found."
            : "Could not load the exam. Please try again.",
        );
      }
    }

    loadAttempt(attemptId);
  }, [attemptId, navigate]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [status]);

  const answeredCount =
    attempt?.questions.filter((q) => isAnswered(q)).length ?? 0;
  const unanswered = attempt?.questions.filter((q) => !isAnswered(q)) ?? [];
  const backToQuestion = unanswered.length
    ? unanswered[0].position
    : (attempt?.questions.length ?? 1);

  async function onSubmitExam() {
    if (!attemptId) return;

    setMessage("");
    setIsSubmitting(true);

    try {
      await submitExam(attemptId);
      navigate(`/exams/${attemptId}/result`);
    } catch (error) {
      setIsSubmitting(false);
      setMessage(
        error instanceof ApiError && error.status === 404
          ? "The exam could not be found."
          : "Could not submit the exam. Please try again.",
      );
    }
  }

  return (
    <section className="mx-auto max-w-2xl rounded-card border border-line bg-surface p-5 shadow-card sm:p-8">
      <title> Review Answers | Agile Practice Exam</title>
      <h1
        className="text-xl text-center outline-none"
        ref={headingRef}
        tabIndex={-1}
      >
        Review your answers
      </h1>
      {status === "loading" && <p role="status">Loading review...</p>}
      {status === "error" && <p role="alert">{message}</p>}
      {status === "ready" && attempt && (
        <>
          <p className="mt-2 text-fg-muted text-center">
            <span className="text-accent font-bold">{answeredCount}</span> out
            of {attempt.questions.length} answered
          </p>
          <ul className="mt-8 flex flex-wrap justify-center gap-3">
            {attempt.questions.map((q) => (
              <li key={q.id}>
                <Link
                  to={`/exams/${attemptId}/questions/${q.position}`}
                  className={`flex h-12 w-12 items-center justify-center rounded-tile border hover:shadow-raised ${
                    isAnswered(q)
                      ? "border-line-strong bg-accent-soft text-accent hover:border-accent"
                      : "border-warning-line bg-warning-soft text-warning-fg hover:border-warning-fg"
                  }`}
                >
                  {q.position}{" "}
                  <span className="sr-only">
                    {isAnswered(q) ? "answered" : "unanswered"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div
            aria-hidden="true"
            className="flex justify-center gap-5 text-[13px] text-fg-muted mt-5"
          >
            <span className="flex items-center gap-1.5">
              <i className="size-3 rounded border border-line-strong bg-accent-soft" />{" "}
              Answered
            </span>
            <span className="flex items-center gap-1.5">
              <i className="size-3 rounded border border-warning-line bg-warning-soft" />{" "}
              Unanswered
            </span>
          </div>
          {unanswered.length > 0 && (
            <p className="mt-6 text-center text-fg-muted">
              {unanswered.length}{" "}
              {unanswered.length === 1 ? "question is" : "questions are"}{" "}
              unanswered. You can still submit.
            </p>
          )}
          {message && (
            <p role="alert" className="mt-6 text-center">
              {message}
            </p>
          )}
          <div className="mt-10 flex gap-3 justify-center">
            <button
              type="button"
              className="btn-primary"
              disabled={isSubmitting}
              onClick={onSubmitExam}
            >
              {isSubmitting ? "Submitting..." : "Submit exam"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={isSubmitting}
              onClick={() =>
                navigate(`/exams/${attemptId}/questions/${backToQuestion}`)
              }
            >
              Back to question {backToQuestion}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
