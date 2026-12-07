import { z } from "zod";

export function parseAcceptedAnswers(value: string): string[] {
  return [
    ...new Set(
      value
        .split(";")
        .map((a) => a.trim())
        .filter(Boolean),
    ),
  ];
}

export function formatAcceptedAnswers(answers: string[]): string {
  return answers.join("; ");
}

const basefields = z.object({
  category: z.string().trim().min(1, "Select a category").max(100),
  questionText: z.string().trim().min(1, "Provide a question"),
  newCategory: z.string().trim().max(100),
});

const optionSchema = z.object({
  text: z.string().trim().min(1, "Answer option can't be empty"),
  isCorrect: z.boolean(),
});

const multipleChoiceSchema = basefields.extend({
  answerType: z.literal("MULTIPLE_CHOICE"),
  options: z
    .array(optionSchema)
    .min(2, "Add at least 2 answer options")
    .max(10, "At most 10 answer options")
    .refine((opts) => opts.some((o) => o.isCorrect), {
      message: "Tick at least one correct option",
    }),
});

const shortAnswerSchema = basefields.extend({
  answerType: z.literal("SHORT_ANSWER"),
  modelAnswer: z
    .string()
    .trim()
    .min(1, "Provide a model answer")
    .refine((v) => parseAcceptedAnswers(v).length > 0, {
      error: "Provide at least one answer",
    }),
});

export const questionFormSchema = z
  .discriminatedUnion("answerType", [multipleChoiceSchema, shortAnswerSchema])
  .refine(
    (data) => data.category !== "__NEW__" || data.newCategory.length > 0,
    { error: "Provide new category name", path: ["newCategory"] },
  );

export type QuestionFormValues = z.infer<typeof questionFormSchema>;
