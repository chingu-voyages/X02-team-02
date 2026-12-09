import { useState, useEffect, useRef } from "react";
import { getExamsHistory } from "../api/exams";
import type { ExamHistoryItem } from "@x02/shared";
import { Link } from "react-router";
import { scorePercent } from "../utils/utils";
import { ChevronRight, Star } from "lucide-react";

type Status = "loading" | "error" | "ready";

export default function JournalPage() {
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [status, setStatus] = useState<Status>("loading");
  const [attempts, setAttempts] = useState<ExamHistoryItem[]>([]);
  const [message, setMessage] = useState<string>("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    async function loadExamsHistory() {
      try {
        const response = await getExamsHistory();
        setAttempts(response.attempts);
        setStatus("ready");
      } catch {
        setStatus("error");
        setMessage("Could not load past attempts");
      }
    }

    loadExamsHistory();
  }, []);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const categories = [...new Set(attempts.map((a) => a.category))];
  const filteredAttempts =
    categoryFilter === "ALL"
      ? attempts
      : attempts.filter((a) => a.category === categoryFilter);
  const percents = filteredAttempts.map((a) => scorePercent(a.score, a.total));
  const bestPercent = Math.max(...percents);
  const avgPercent = Math.round(
    percents.reduce((sum, n) => sum + n, 0) / percents.length,
  );

  return (
    <section>
      <title>Journal | Agile Practice Exam</title>
      <h1 className="text-xl outline-none mb-6" ref={headingRef} tabIndex={-1}>
        My journal
      </h1>
      {status === "loading" && <p role="status">Loading past attempts...</p>}
      {status === "error" && <p role="alert">{message}</p>}
      {status === "ready" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1">
            {/* Category filter */}
            <div>
              <label htmlFor="categoryFilter" className="sr-only">
                Category filter
              </label>
              <select
                id="categoryFilter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="field"
              >
                <option value="ALL">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            {/* Stats cards */}
            {filteredAttempts.length > 0 && (
              <div className="mt-6 grid grid-cols-3 md:grid-cols-1 gap-3">
                {/* Best score */}
                <div className="bg-glow-soft border border-glow-line rounded-control p-5 flex flex-col justify-between">
                  <div className="flex justify-between mb-1">
                    <p className="eyebrow">Best score</p>
                    <Star
                      className="inline size-4 text-glow fill-glow"
                      aria-hidden="true"
                    />
                  </div>

                  <span className="num font-medium text-2xl text-glow-fg">
                    {bestPercent}%
                  </span>
                </div>
                {/* Average score */}
                <div className="bg-surface border border-line rounded-control p-5">
                  <p className="eyebrow mb-1">Average score</p>
                  <span
                    className={`num text-2xl font-medium ${avgPercent >= 80 ? "text-success-fg" : avgPercent >= 50 ? "text-warning-fg" : "text-danger-fg"}`}
                  >
                    {avgPercent}%
                  </span>
                </div>
                {/* Total attempts */}
                <div className="bg-surface border border-line rounded-control p-5">
                  <p className="eyebrow mb-1">Total attempts</p>
                  <span className="num text-2xl font-medium text-fg">
                    {filteredAttempts.length}
                  </span>
                </div>
              </div>
            )}
          </div>
          <div className="md:col-span-2 md:max-h-[calc(100vh-11rem)] md:overflow-y-auto md:pr-2 scrollbar-thin">
            <h3 className="text-lg outline-none mb-2">Past attempts</h3>
            {attempts.length === 0 && (
              <p>
                No past attempts yet. Finish an exam to view the attempt here.{" "}
                <Link to="/exams">Choose an exam</Link>
              </p>
            )}
            {attempts.length > 0 && filteredAttempts.length === 0 && (
              <p>No past attempts in the {categoryFilter} category.</p>
            )}
            {attempts.length > 0 && filteredAttempts.length > 0 && (
              <table className="w-full border-separate border-spacing-y-2 text-left">
                <thead>
                  <tr className="eyebrow">
                    <th className="px-4 pb-1">Date</th>
                    <th className="px-4 pb-1">Category</th>
                    <th className="px-4 pb-1">Score</th>
                    <th className="px-4 pb-1">
                      <span className="sr-only">View details</span>
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAttempts.map((a) => {
                    const formattedDate = new Date(a.finishedAt).toLocaleString(
                      "en-GB",
                      {
                        day: "numeric",
                        month: "short",
                        year: "2-digit",
                      },
                    );
                    return (
                      <tr
                        key={a.attemptId}
                        className="group relative cursor-pointer"
                      >
                        <td className="cell whitespace-nowrap">
                          {formattedDate}
                        </td>
                        <td className="cell">
                          <Link
                            to={`/exams/${a.attemptId}/result`}
                            className="after:absolute after:inset-0"
                          >
                            {a.category}
                            <span className="sr-only">
                              , taken {formattedDate}, score{" "}
                              {scorePercent(a.score, a.total)} percent
                            </span>
                          </Link>
                        </td>
                        <td className="cell">
                          {scorePercent(a.score, a.total)}%
                        </td>
                        <td className="cell text-right text-accent font-medium hover:text-accent-hover">
                          <span className="sr-only sm:not-sr-only">
                            Details
                          </span>{" "}
                          <ChevronRight
                            aria-hidden="true"
                            className="inline size-4 transition-transform group-hover:translate-x-0.5"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
