import { useState, useEffect } from "react";
import { getExamCategories } from "../api/exams";
import {
  useForm,
  useWatch,
  useFieldArray,
  type SubmitHandler,
  type FieldErrors,
  type FieldPath,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  questionFormSchema,
  type QuestionFormValues,
} from "../schemas/questionSchema.ts";
import { type CreateQuestionInput } from "@x02/shared";
import { createQuestion } from "../api/questions.ts";
import {
  toCreateQuestionPayload,
  toFormFieldName,
} from "../api/questionMapper.ts";
import { ApiError } from "../api/client.ts";
import { useNavigate } from "react-router";
import { X } from "lucide-react";

type MultipleChoiceValues = Extract<
  QuestionFormValues,
  { answerType: "MULTIPLE_CHOICE" }
>;
type ShortAnswerValues = Extract<
  QuestionFormValues,
  { answerType: "SHORT_ANSWER" }
>;

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 10;

type Status = "loading" | "error" | "ready";

export default function NewQuestionForm() {
  const [status, setStatus] = useState<Status>("loading");
  const [categories, setCategories] = useState<string[]>([]);
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    async function loadCategories() {
      try {
        const response = await getExamCategories();
        setCategories(response.categories);
        setStatus("ready");
      } catch {
        setStatus("error");
        setMessage("Could not load the categories");
      }
    }

    loadCategories();
  }, []);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<QuestionFormValues>({
    resolver: zodResolver(questionFormSchema),
    mode: "onTouched",
    defaultValues: {
      category: "",
      newCategory: "",
      answerType: "MULTIPLE_CHOICE",
      questionText: "",
      options: [
        { text: "", isCorrect: false },
        { text: "", isCorrect: false },
      ],
    },
  });

  const navigate = useNavigate();

  const optionErrors = (errors as FieldErrors<MultipleChoiceValues>).options;
  const modelAnswerError = (errors as FieldErrors<ShortAnswerValues>)
    .modelAnswer;

  const answerType = useWatch({ control, name: "answerType" });
  const category = useWatch({ control, name: "category" });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "options",
  });
  const onSubmit: SubmitHandler<QuestionFormValues> = async (data) => {
    const request: CreateQuestionInput = toCreateQuestionPayload(data);

    if (data.category === "__NEW__") {
      const existing = categories.find(
        (c) => c.toLowerCase() === data.newCategory.toLowerCase(),
      );

      if (existing) {
        setError(
          "newCategory",
          {
            type: "validate",
            message: `${existing} already exists. Select it from the list.`,
          },
          { shouldFocus: true },
        );
        return;
      }
    }

    try {
      await createQuestion(request);
      navigate("/questions");
    } catch (error) {
      if (error instanceof ApiError) {
        // input field error
        if (error.fieldErrors.length > 0) {
          let hasHandledFieldError = false;

          for (const { field, message } of error.fieldErrors) {
            const formField = toFormFieldName(field);

            if (formField) {
              setError(
                formField as FieldPath<QuestionFormValues>,
                { type: "server", message },
                { shouldFocus: !hasHandledFieldError },
              );
              hasHandledFieldError = true;
            }
          }
          if (hasHandledFieldError) return;
        }
        // form-level error
        setError("root.server", {
          type: String(error.status),
          message: error.message,
        });

        return;
      }

      // network error
      setError("root.server", {
        type: "network",
        message: "Couldn't reach the server. Please try again.",
      });
    }
  };

  function onCancel() {
    navigate("/questions");
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="max-w-xl space-y-5"
      noValidate
    >
      {/* Category and Answer inputs */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className="label">
            Category
          </label>

          <select
            id="category"
            {...register("category")}
            aria-invalid={!!errors.category}
            aria-describedby="category-error"
            className="field"
          >
            <option value="">Select a category</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="__NEW__">New category</option>
          </select>

          {status === "error" && (
            <p role="alert" className="field-error">
              {message}
            </p>
          )}

          {errors?.category && (
            <p id="category-error" role="alert" className="field-error">
              {errors.category.message}
            </p>
          )}

          {category === "__NEW__" && (
            <>
              <label htmlFor="newCategory" className="label mt-2">
                New category name
              </label>

              <input
                type="text"
                id="newCategory"
                {...register("newCategory")}
                aria-invalid={!!errors.newCategory}
                aria-describedby="newCategory-error"
                className="field"
              />
              {errors.newCategory && (
                <p id="newCategory-error" role="alert" className="field-error">
                  {errors.newCategory.message}
                </p>
              )}
            </>
          )}
        </div>

        <div>
          <label htmlFor="answerType" className="label">
            Answer type
          </label>

          <select
            id="answerType"
            {...register("answerType")}
            aria-invalid={!!errors.answerType}
            aria-describedby="answerType-error"
            className="field"
          >
            <option value="MULTIPLE_CHOICE">Multiple choice</option>
            <option value="SHORT_ANSWER">Short answer</option>
          </select>

          {errors?.answerType && (
            <p id="answerType-error" role="alert" className="field-error">
              {errors.answerType.message}
            </p>
          )}
        </div>
      </div>

      {/* Question text input */}
      <div>
        <label htmlFor="questionText" className="label">
          Question text
        </label>

        <textarea
          id="questionText"
          {...register("questionText")}
          aria-invalid={!!errors.questionText}
          aria-describedby="questionText-error"
          rows={5}
          placeholder="Write your question here..."
          className="field min-h-28"
        ></textarea>

        {errors?.questionText && (
          <p id="questionText-error" role="alert" className="field-error">
            {errors.questionText.message}
          </p>
        )}
      </div>

      {/* Multiple choice fields */}
      {answerType === "MULTIPLE_CHOICE" ? (
        <fieldset className="space-y-2">
          <legend className="label">
            Answer options (tick the correct ones)
          </legend>

          {fields.map((field, index) => {
            const letter = String.fromCharCode(65 + index);

            return (
              <div key={field.id}>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    {...register(`options.${index}.isCorrect`, {
                      deps: "options",
                    })}
                    aria-label={`Option ${letter} is correct`}
                    className="size-5 shrink-0"
                  />
                  <input
                    type="text"
                    {...register(`options.${index}.text`)}
                    aria-label={`Option ${letter} text`}
                    aria-invalid={!!optionErrors?.[index]?.text}
                    placeholder={`Option ${letter}`}
                    className="field"
                  />
                  <button
                    type="button"
                    aria-label={`Remove option ${letter}`}
                    disabled={fields.length <= MIN_OPTIONS}
                    onClick={() => remove(index)}
                    className="rounded-md px-3 py-2 border border-line-strong bg-surface text-accent enabled:hover:border-accent disabled:opacity-40"
                  >
                    <X className="inline size-3.5" aria-hidden="true" />
                  </button>
                </div>

                {optionErrors?.[index]?.text && (
                  <p role="alert" className="field-error">
                    {optionErrors[index].text.message}
                  </p>
                )}
              </div>
            );
          })}

          {/* Array-level errors */}
          {optionErrors?.root && (
            <p role="alert" className="field-error">
              {optionErrors.root.message}
            </p>
          )}

          {/* Add option */}
          <button
            type="button"
            disabled={fields.length >= MAX_OPTIONS}
            onClick={() => append({ text: "", isCorrect: false })}
            className="text-sm font-medium text-accent-fg hover:underline disabled:opacity-40"
          >
            + Add option
          </button>
        </fieldset>
      ) : (
        // Short answer fields
        <div>
          <label htmlFor="modelAnswer" className="label">
            Accepted answers
          </label>

          <p id="modelAnswer-hint" className="mb-2 text-sm text-fg-muted">
            Separate multiple accepted answers with a semicolon (;). An answer
            counts as correct if it matches any of them. Upper and lower case
            and a full stop at the end are ignored.
          </p>

          <textarea
            id="modelAnswer"
            {...register("modelAnswer")}
            aria-invalid={!!modelAnswerError}
            aria-describedby={
              modelAnswerError
                ? "modelAnswer-hint modelAnswer-error"
                : "modelAnswer-hint"
            }
            rows={3}
            placeholder="E.g. fifteen minutes; 15 minutes; 15"
            className="field"
          />

          {modelAnswerError && (
            <p id="modelAnswer-error" role="alert" className="field-error">
              {modelAnswerError.message}
            </p>
          )}
        </div>
      )}

      {errors.root?.server && (
        <p className="field-error" role="alert">
          {errors.root.server.message}
        </p>
      )}

      {/* Form actions */}
      <div className="flex gap-3">
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          Submit question
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancel
        </button>
      </div>
    </form>
  );
}
