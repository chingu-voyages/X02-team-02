type QuestionResultCardProps = {
  position: number;
  text: string;
  isCorrect: boolean;
  yourAnswer: string;
  correctAnswer: string;
};

export default function QuestionResultCard({
  position,
  text,
  isCorrect,
  yourAnswer,
  correctAnswer,
}: QuestionResultCardProps) {
  return (
    <li
      className={`rounded-control border p-5 ${isCorrect ? "bg-success-soft border-success-line" : "bg-danger-soft border-danger-line"}`}
    >
      <p className="font-semibold">
        {position}. {text}
      </p>
      <p className="mt-1">
        <strong className={isCorrect ? "text-success-fg" : "text-danger-fg"}>
          {isCorrect ? "✓ Correct" : "✗ Incorrect"}
        </strong>
      </p>
      <p className="mt-1 text-fg-muted">
        <span className="font-medium">Your answer:</span> {yourAnswer}
      </p>
      {!isCorrect && (
        <p className="text-fg-muted">
          <span className="font-medium">Correct answer:</span> {correctAnswer}
        </p>
      )}
    </li>
  );
}
