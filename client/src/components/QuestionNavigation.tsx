type QuestionNavigationProps = {
  total: number;
  position: number;
  answeredQuestions: number[];
  onNavigate: (questionNumber: number) => void;
  onReview: () => void;
};

export default function QuestionNavigation({
  total,
  position,
  answeredQuestions,
  onNavigate,
  onReview,
}: QuestionNavigationProps) {
  const questionNumbers = Array.from({ length: total }, (_, i) => i + 1);

  return (
    <nav
      aria-label="Exam question navigation"
      className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <div>
        <p className="eyebrow mb-3">Jump to question</p>
        <ul className="flex flex-wrap gap-2">
          {questionNumbers.map((num) => {
            const isActive = num === position;
            const isAnswered = answeredQuestions.includes(num);
            return (
              <li key={num}>
                <button
                  type="button"
                  onClick={() => onNavigate(num)}
                  aria-current={isActive ? "step" : undefined}
                  aria-label={`Question ${num}${isAnswered ? ", answered" : ", unanswered"}${isActive ? ", current question" : ""}`}
                  className={`flex size-11 items-center justify-center rounded-tile border text-[15px] font-bold tabular-nums transition
                hover:-translate-y-px focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30 ${
                  isActive
                    ? "border-accent bg-accent text-white shadow-button hover:bg-accent-hover"
                    : isAnswered
                      ? "border-line-strong bg-accent-soft text-accent hover:border-accent"
                      : "border-line bg-surface text-fg-muted hover:border-line-hover hover:bg-page hover:text-fg"
                }`}
                >
                  {num}
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={onReview}
              className="flex h-11 items-center rounded-tile border border-line-strong bg-surface px-4 text-[15px] font-bold text-accent transition
                   hover:-translate-y-px hover:border-line-hover hover:bg-page
                   focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30"
            >
              Review
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
}
