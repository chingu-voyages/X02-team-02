import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useForm, type FieldPath, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  editQuestionSchema,
  type QuestionReviewDetail,
  type EditQuestionInput,
} from "@x02/shared";
import { ApiError } from "../api/client.ts";
import {
  getQuestionDetailsForReview,
  updateQuestionDuringReview,
} from "../api/questions.ts";
import { getExamCategories } from "../api/exams";
import {
  parseAcceptedAnswers,
  formatAcceptedAnswers,
} from "../schemas/questionSchema.ts";

type Status = "loading" | "error" | "ready";

type MultipleChoiceInput = Extract<
  EditQuestionInput,
  { answerType: "MULTIPLE_CHOICE" }
>;

// type ShortAnswerInput = Extract<
//   EditQuestionInput,
//   { answerType: "SHORT_ANSWER" }
// >;

/* type EssayInput = Extract<
  EditQuestionInput,
  { answerType: "ESSAY" }
>; */

function findCategory(categories: string[], category: string) {
  return categories.find((c) => c.toLowerCase() === category.toLowerCase());
}

function buildCategoryOptions(approved: string[], own: string) {
  return findCategory(approved, own)
    ? approved
    : [...approved, own].sort((a, b) => a.localeCompare(b));
}

function toEditInput(
  question: QuestionReviewDetail,
  categories: string[],
): EditQuestionInput {
  return {
    answerType: question.answerType,
    content: question.content,
    answerKey: question.answerKey,
    category: findCategory(categories, question.category) ?? question.category,
    difficulty: question.difficulty ?? undefined,
  } as EditQuestionInput;
}

function EditQuestionForm({
  question,
  categories,
}: {
  question: QuestionReviewDetail;
  categories: string[];
}) {
  const navigate = useNavigate();

  const [acceptedText, setAcceptedText] = useState(() =>
    question.answerType === "SHORT_ANSWER"
      ? formatAcceptedAnswers(question.answerKey.acceptedAnswers)
      : "",
  );

  const {
    register,
    handleSubmit,
    watch,
    getValues,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EditQuestionInput>({
    resolver: zodResolver(editQuestionSchema),
    mode: "onTouched",
    defaultValues: toEditInput(question, categories),
  });

  const answerType = watch("answerType");
  const content = watch("content");
  const answerKey = watch("answerKey");

  const categoryOptions = buildCategoryOptions(categories, question.category);

  const onSubmit: SubmitHandler<EditQuestionInput> = async (data) => {
    try {
      const payload = {
        ...data,
        difficulty: data.difficulty?.trim() || undefined,
      } as EditQuestionInput;

      await updateQuestionDuringReview(question.id, payload);

      navigate(`/questions/${question.id}`);
    } catch (error) {
      if (error instanceof ApiError) {
        let hasHandledFieldError = false;

        for (const { field, message } of error.fieldErrors) {
          setError(
            field as FieldPath<EditQuestionInput>,
            { type: "server", message },
            { shouldFocus: !hasHandledFieldError },
          );

          hasHandledFieldError = true;
        }

        if (hasHandledFieldError) return;

        setError("root.server", {
          type: String(error.status),
          message: error.message,
        });

        return;
      }

      setError("root.server", {
        type: "network",
        message: "Couldn't reach the server. Please try again.",
      });
    }
  };

  function updateCorrectOption(optionId: string, checked: boolean) {
    const current = (getValues("answerKey") as MultipleChoiceInput["answerKey"])
      .correctOptionIds;

    const next = checked
      ? [...current, optionId]
      : current.filter((id) => id !== optionId);

    setValue(
      "answerKey" as FieldPath<EditQuestionInput>,
      { correctOptionIds: next } as EditQuestionInput["answerKey"],
      { shouldDirty: true, shouldValidate: true },
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="max-w-xl space-y-5"
      noValidate
    >
      <div>
        <label htmlFor="category" className="label">
          Category
        </label>

        <select
          id="category"
          {...register("category")}
          aria-invalid={!!errors.category}
          className="field"
        >
          <option value="">Select a category</option>
          {categoryOptions.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {errors.category && (
          <p role="alert" className="field-error">
            {errors.category.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="answerType" className="label">
          Answer type
        </label>

        <select
          id="answerType"
          value={answerType}
          disabled
          className="field opacity-70"
        >
          <option value="MULTIPLE_CHOICE">Multiple choice</option>
          <option value="SHORT_ANSWER">Short answer</option>
          <option value="ESSAY">Essay</option>
        </select>

        <p className="text-sm text-fg-muted mt-1">
          The answer type cannot be changed during review.
        </p>
      </div>

      <div>
        <label htmlFor="questionText" className="label">
          Question text
        </label>

        <textarea
          id="questionText"
          {...register("content.text" as FieldPath<EditQuestionInput>)}
          rows={5}
          className="field min-h-28"
          aria-invalid={!!errors.content}
        />

        {errors.content?.text && (
          <p role="alert" className="field-error">
            {errors.content.text.message}
          </p>
        )}
      </div>

      {answerType === "MULTIPLE_CHOICE" && (
        <fieldset className="space-y-3">
          <legend className="label">
            Answer options (tick the correct ones)
          </legend>

          {(content as MultipleChoiceInput["content"]).options.map(
            (option, index) => {
              const correctIds = (answerKey as MultipleChoiceInput["answerKey"])
                .correctOptionIds;

              return (
                <div key={option.id}>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      aria-label={`Option ${option.id.toUpperCase()} is correct`}
                      checked={correctIds.includes(option.id)}
                      onChange={(event) =>
                        updateCorrectOption(option.id, event.target.checked)
                      }
                      className="size-5 shrink-0"
                    />

                    <input
                      type="text"
                      aria-label={`Option ${option.id.toUpperCase()} text`}
                      {...register(
                        `content.options.${index}.text` as FieldPath<EditQuestionInput>,
                      )}
                      className="field"
                    />
                  </div>
                </div>
              );
            },
          )}

          {errors.answerKey && (
            <p role="alert" className="field-error">
              {errors.answerKey.message}
            </p>
          )}
        </fieldset>
      )}

      {answerType === "SHORT_ANSWER" && (
        <div>
          <label htmlFor="acceptedAnswers" className="label">
            Accepted answers
          </label>

          <p id="acceptedAnswers-hint" className="mb-2 text-sm text-fg-muted">
            Separate multiple accepted answers with a semicolon (;). An answer
            counts as correct if it matches any of them. Upper and lower case
            and a full stop at the end are ignored.
          </p>

          <textarea
            id="acceptedAnswers"
            rows={4}
            className="field"
            value={acceptedText}
            aria-describedby="acceptedAnswers-hint"
            placeholder="E.g. fifteen minutes; 15 minutes; 15"
            onChange={(event) => {
              setAcceptedText(event.target.value);
              setValue(
                "answerKey" as FieldPath<EditQuestionInput>,
                {
                  acceptedAnswers: parseAcceptedAnswers(event.target.value),
                } as EditQuestionInput["answerKey"],
                { shouldDirty: true, shouldValidate: true },
              );
            }}
          />

          {(
            errors.answerKey as
              { acceptedAnswers?: { message?: string } } | undefined
          )?.acceptedAnswers?.message && (
            <p role="alert" className="field-error">
              {
                (errors.answerKey as { acceptedAnswers?: { message?: string } })
                  .acceptedAnswers!.message
              }
            </p>
          )}
        </div>
      )}

      {answerType === "ESSAY" && (
        <div>
          <label htmlFor="rubric" className="label">
            Evaluation rubric
          </label>

          <textarea
            id="rubric"
            rows={6}
            className="field"
            {...register("answerKey.rubric" as FieldPath<EditQuestionInput>)}
          />

          {errors.answerKey && (
            <p role="alert" className="field-error">
              {errors.answerKey.message}
            </p>
          )}
        </div>
      )}

      <div>
        <label htmlFor="difficulty" className="label">
          Difficulty
        </label>

        <input
          id="difficulty"
          type="text"
          placeholder="Optional"
          {...register("difficulty")}
          className="field"
        />

        {errors.difficulty && (
          <p role="alert" className="field-error">
            {errors.difficulty.message}
          </p>
        )}
      </div>

      {errors.root?.server && (
        <p role="alert" className="field-error">
          {errors.root.server.message}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? "Saving..." : "Save changes"}
        </button>

        <Link to={`/questions/${question.id}`} className="btn-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}

export default function EditQuestionPage() {
  const { questionId } = useParams<{ questionId: string }>();

  const [question, setQuestion] = useState<QuestionReviewDetail>();
  const [categories, setCategories] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!questionId) {
      setStatus("error");
      setMessage("The question could not be found.");
      return;
    }

    let ignore = false;

    async function loadQuestion() {
      try {
        const [response, categoriesResponse] = await Promise.all([
          getQuestionDetailsForReview(questionId!),
          getExamCategories().catch(() => null),
        ]);

        if (ignore) return;

        if (response.question.reviewStatus !== "PENDING") {
          setMessage("Only questions pending review can be edited.");
          setStatus("error");
          return;
        }

        setCategories(categoriesResponse?.categories ?? []);
        setQuestion(response.question);
        setStatus("ready");
      } catch (error) {
        if (ignore) return;

        setMessage(
          error instanceof ApiError && error.status === 404
            ? "The question could not be found."
            : "Could not load question details. Please try again.",
        );
        setStatus("error");
      }
    }

    loadQuestion();

    return () => {
      ignore = true;
    };
  }, [questionId]);

  return (
    <section>
      <title>Edit Question | Agile Practice Exam</title>
      <h1 className="text-xl outline-none mb-6">Edit question</h1>

      {status === "loading" && <p role="status">Loading question details...</p>}

      {status === "error" && (
        <>
          <p role="alert">{message}</p>
          <Link to="/questions" className="btn-secondary mt-6 inline-block">
            Back to questions
          </Link>
        </>
      )}

      {status === "ready" && question && (
        <>
          <p className="text-sm text-fg-muted mb-6">
            Edit the question before completing its review.
          </p>

          <EditQuestionForm
            key={question.id}
            question={question}
            categories={categories}
          />
        </>
      )}
    </section>
  );
}
