import { Link } from "react-router";
import { useState, useEffect, useRef } from "react";
import { getQuestions } from "../api/questions.ts";
import type { LoadedQuestion, QuestionReviewStatus } from "@x02/shared";
import { useAuth } from "../auth/useAuth.ts";
import { statusStyles, statusLabels } from "../utils/utils.ts";
import { ChevronRight, Plus } from "lucide-react";

type StatusFilter = QuestionReviewStatus | "ALL";

const filterOptions: { label: string; value: StatusFilter }[] = [
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Flagged", value: "FLAGGED" },
  { label: "All", value: "ALL" },
];

const PAGE_SIZE = 20;

export default function QuestionsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    isAdmin ? "PENDING" : "ALL",
  );
  const [questions, setQuestions] = useState<LoadedQuestion[]>([]);

  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });

  const [statusCounts, setStatusCounts] = useState<
    Partial<Record<QuestionReviewStatus, number>>
  >({});

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let ignore = false;

    setIsLoading(true);
    setError(null);

    getQuestions({
      page,
      limit: PAGE_SIZE,
      status: statusFilter,
    })
      .then((data) => {
        if (ignore) return;

        setQuestions(data.questions);
        setPagination(data.pagination);
        setStatusCounts(data.statusCounts ?? {});
      })
      .catch(() => {
        if (!ignore) {
          setError("Couldn't load questions.");
        }
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [page, statusFilter]);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  function countFor(value: StatusFilter) {
    if (value === "ALL") return pagination.total;

    return statusCounts[value] ?? 0;
  }

  const activeLabel =
    filterOptions.find((o) => o.value === statusFilter)?.label ?? "";

  return (
    <section>
      <title>Questions | Agile Practice Exam</title>
      <h1 className="mb-4 text-xl outline-none" ref={headingRef} tabIndex={-1}>
        {isAdmin ? "Questions" : "My questions"}
      </h1>

      <div className="mb-6 flex flex-wrap justify-between items-center gap-4">
        <div
          role="group"
          aria-label="Filter by status"
          className="flex flex-wrap gap-2"
        >
          {filterOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={statusFilter === option.value}
              onClick={() => {
                setStatusFilter(option.value);
                setPage(1);
              }}
              className={`rounded-full px-4 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30 transition ${
                statusFilter === option.value
                  ? "bg-accent text-white font-bold"
                  : "bg-surface border border-line text-fg-muted hover:border-accent"
              }`}
            >
              {option.label}
              {option.value !== "ALL" && ` (${countFor(option.value)})`}
            </button>
          ))}
        </div>

        <Link to="/questions/new" className="btn-primary text-sm">
          <Plus className="inline size-4" aria-hidden="true" /> New Question
        </Link>
      </div>

      <div>
        {isLoading && <p>Loading questions...</p>}
        {error && <p role="alert">{error}</p>}
        {!isLoading && !error && questions.length === 0 && (
          <p className="text-fg-muted">
            {statusFilter === "ALL"
              ? "No questions yet."
              : `No ${activeLabel.toLowerCase()} questions.`}
          </p>
        )}
        {!isLoading && !error && questions.length > 0 && (
          <table className="w-full table-fixed border-separate border-spacing-y-2 text-left">
            <thead>
              <tr className="eyebrow">
                <th className="px-4 pb-1">Question</th>
                <th className="hidden w-32 truncate px-4 pb-1 sm:table-cell">
                  Category
                </th>
                <th className="w-28 px-4 pb-1">Status</th>
                <th className="w-36 hidden px-4 pb-1 md:table-cell">
                  {isAdmin ? "Submitted by" : "Submitted on"}
                </th>
                <th className="w-10 sm:w-28 px-4 pb-1">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {questions.map((question) => (
                <tr key={question.id} className="group cursor-pointer">
                  <td className="cell truncate">{question.content.text}</td>
                  <td
                    title={question.category}
                    className="cell hidden sm:table-cell"
                  >
                    {question.category}
                  </td>
                  <td className="cell">
                    <span
                      className={`badge ${statusStyles[question.reviewStatus]}`}
                    >
                      {statusLabels[question.reviewStatus]}
                    </span>
                  </td>
                  <td className="cell hidden md:table-cell">
                    {isAdmin
                      ? question.author.username
                      : new Date(question.createdAt).toLocaleString("en-GB", {
                          day: "numeric",
                          month: "short",
                        })}
                  </td>
                  <td className="cell text-right text-accent font-medium hover:text-accent-hover">
                    <Link to={`/questions/${question.id}`}>
                      <span className="sr-only sm:not-sr-only">Details</span>{" "}
                      <ChevronRight
                        aria-hidden="true"
                        className="inline size-4 transition-transform group-hover:translate-x-0.5"
                      />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!isLoading && !error && pagination.totalPages > 0 && (
          <nav
            aria-label="Questions pagination"
            className="mt-6 flex items-center justify-between"
          >
            <button
              type="button"
              className="btn-secondary"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>

            <span aria-live="polite">
              Page {pagination.page} of {pagination.totalPages}
            </span>

            <button
              type="button"
              className="btn-secondary"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </nav>
        )}
      </div>
    </section>
  );
}
