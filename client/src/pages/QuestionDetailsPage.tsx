import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router";
import type { QuestionDetail } from "@x02/shared";
import { getQuestionDetails } from "../api/questions";
import { ApiError } from "../api/client.ts";
import { useAuth } from "../auth/useAuth.ts";
import {
  statusStyles,
  statusLabels,
  answerTypeLabels,
} from "../utils/utils.ts";

type Status = "loading" | "error" | "ready";

export default function QuestionDetailsPage() {
  const { questionId } = useParams<{ questionId: string }>();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [question, setQuestion] = useState<QuestionDetail>();
  const [status, setStatus] = useState<Status>("loading");
  const [message, setMessage] = useState<string>("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!questionId) return;

    async function loadQuestion(questionId: string) {
      try {
        const response = await getQuestionDetails(questionId);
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
  }, [questionId]);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section>
      <h1 className="text-xl outline-none mb-6" ref={headingRef} tabIndex={-1}>
        Question details
      </h1>
      {status === "loading" && <p role="status">Loading question details...</p>}
      {status === "error" && <p role="alert">{message}</p>}
      {status === "ready" && question && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            <div className="md:col-span-2">
              {/* Question */}
              <h2 className="eyebrow mb-1">Question</h2>
              <div className="rounded-control bg-surface border border-line p-4 mb-4">
                {question.content.text}
              </div>
              {/* Answers */}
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
              {question.answerType === "MULTIPLE_CHOICE" && (
                <>
                  <h2 className="eyebrow mb-1">Answer options</h2>
                  <ul className="flex flex-col gap-2">
                    {question.content.options.map((o) => {
                      const isCorrect =
                        question.answerKey.correctOptionIds.includes(o.id);
                      return (
                        <li
                          key={o.id}
                          className={`rounded-control border px-4 py-3 flex justify-between ${isCorrect ? "bg-success-soft border-success-line text-success-fg" : "bg-surface border-line"}`}
                        >
                          <div className="flex gap-4">
                            <span
                              className={
                                isCorrect
                                  ? "text-success-fg font-bold"
                                  : "text-fg-muted font-bold"
                              }
                            >
                              {o.id.toUpperCase()}
                            </span>
                            <span>{o.text}</span>
                          </div>
                          {isCorrect && (
                            <span className="font-bold">
                              <span aria-hidden="true">✓ </span> Correct
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>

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

              {isAdmin && (
                <div className="mb-4">
                  <dt className="eyebrow">Submitted by</dt>
                  <dd>{question.author.username}</dd>
                </div>
              )}

              <div>
                <dt className="eyebrow">Submitted on</dt>
                <time>
                  {new Date(question?.createdAt).toLocaleString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </time>
              </div>
            </dl>
          </div>

          <div className="flex flex-col-reverse items-start md:flex-row md:items-center md:justify-between gap-4 mt-8">
            <Link to="/questions" className="btn-secondary">
              Back to questions
            </Link>
            {isAdmin && (
              <div
                role="group"
                aria-label="Review actions"
                className="flex gap-3"
              >
                <button type="button" disabled className="btn-danger">
                  Reject
                </button>
                <button type="button" disabled className="btn-secondary">
                  Edit
                </button>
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
