import type { PracticeQuestion } from "@x02/shared";
import QuestionNavigation from "../components/QuestionNavigation";

// What the learner has entered for one question.
export type Entry = { optionIds: string[]; text: string };

type QuestionScreenProps = {
  question: PracticeQuestion;
  entry: Entry;
  position: number;
  total: number;
  message?: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  hasReviewStep: boolean;
  answeredQuestions?: number[];
  onNavigate?: (questionNumber: number) => void;
  onReview?: () => void;
  onChooseOption: (optionId: string) => void;
  onText: (text: string) => void;
  onPrevious: () => void;
  onNext: () => void;
};

export default function QuestionScreen({
  question,
  entry,
  position,
  total,
  message,
  headingRef,
  hasReviewStep,
  answeredQuestions,
  onNavigate,
  onReview,
  onChooseOption,
  onText,
  onPrevious,
  onNext,
}: QuestionScreenProps) {
  const isLast = position === total;
  const finishBtnText = hasReviewStep ? "Review answers" : "Finish";

  return (
    <section>
      {/* Progress bar */}
      <p
        aria-live="polite"
        aria-label="Exam progress"
        className="eyebrow mb-2.5"
      >
        Question {position} of {total}
      </p>
      <div
        aria-hidden="true"
        className="h-2 overflow-hidden rounded-full bg-line"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-500"
          style={{ width: `${(position / total) * 100}%` }}
        />
      </div>

      {/* Question card */}
      <div className="mt-6 rounded-card border border-line bg-surface p-5 shadow-card sm:p-8">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-xl font-semibold leading-snug text-fg outline-none"
        >
          {question.text}
        </h1>

        {message && (
          <p role="alert" className="mt-3">
            {message}
          </p>
        )}

        {question.answerType === "MULTIPLE_CHOICE" ? (
          <fieldset className="mt-4 space-y-2">
            <legend className="mb-2 text-sm text-fg-muted">
              {question.multiple
                ? "Select all that apply"
                : "Choose one answer"}
            </legend>
            {question.options.map((option) => (
              <label
                key={option.id}
                className="group flex cursor-pointer items-center gap-3.5 rounded-control border-2 border-line bg-surface p-4 text-[17px]
                  hover:border-line-hover hover:shadow-raised
                 has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:font-bold has-[:checked]:shadow-raised
                 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-accent/20"
              >
                <input
                  type={question.multiple ? "checkbox" : "radio"}
                  name={`question-${question.id}`}
                  checked={entry.optionIds.includes(option.id)}
                  onChange={() => onChooseOption(option.id)}
                  className="accent-accent"
                />
                <span>{option.text}</span>
              </label>
            ))}
          </fieldset>
        ) : (
          <div className="mt-4">
            <label
              htmlFor={`answer-${question.id}`}
              className="mb-1 block text-sm text-fg-muted"
            >
              Your answer
            </label>
            <input
              id={`answer-${question.id}`}
              type="text"
              value={entry.text}
              onChange={(event) => onText(event.target.value)}
              className="field min-h-12 border-2 border-line text-lg"
            />
          </div>
        )}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            className="btn-secondary"
            onClick={onPrevious}
            disabled={position === 1}
          >
            Previous
          </button>
          <button type="button" className="btn-primary" onClick={onNext}>
            {isLast ? finishBtnText : "Next"}
          </button>
        </div>

        {onNavigate && onReview && (
          <div className="mt-6 border-t border-accent-soft pt-5">
            <QuestionNavigation
              total={total}
              position={position}
              answeredQuestions={answeredQuestions ?? []}
              onNavigate={onNavigate}
              onReview={onReview}
            />
          </div>
        )}
      </div>
    </section>
  );
}
