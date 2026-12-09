import { apiFetch } from "./client.ts";
import type {
  CreateQuestionInput,
  CreateQuestionResponse,
  GetQuestionsParams,
  LoadQuestionsResponse,
  GetQuestionDetailsResponse,
  GetQuestionReviewResponse,
  EditQuestionInput,
  EditQuestionResponse,
  QuestionReviewDetail,
  ReviewQuestionInput,
} from "@x02/shared";

export const createQuestion = (body: CreateQuestionInput) => {
  return apiFetch<CreateQuestionResponse>("/questions/create", {
    method: "POST",
    body,
  });
};

export async function getQuestions({
  page = 1,
  limit = 20,
  status,
}: GetQuestionsParams = {}): Promise<LoadQuestionsResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (status && status !== "ALL") {
    params.set("status", status);
  }

  return apiFetch<LoadQuestionsResponse>(
    `/questions?${params.toString()}`,
  );
}

export async function getQuestionDetails(
  questionId: string,
): Promise<GetQuestionDetailsResponse> {
  return apiFetch<GetQuestionDetailsResponse>(
    `/questions/${encodeURIComponent(questionId)}`,
  );
}

export async function getQuestionDetailsForReview(
  questionId: string,
): Promise<GetQuestionReviewResponse> {
  return apiFetch<GetQuestionReviewResponse>(
    `/questions/${encodeURIComponent(questionId)}/review`,
  );
}

export async function updateQuestionDuringReview(
  questionId: string,
  body: EditQuestionInput,
): Promise<EditQuestionResponse> {
  return apiFetch<EditQuestionResponse>(
    `/questions/${encodeURIComponent(questionId)}/review`,
    {
      method: "PATCH",
      body,
    },
  );
}

export async function submitQuestionReview(
  questionId: string,
  body: ReviewQuestionInput,
): Promise<{ message: string; question: QuestionReviewDetail }> {
  return apiFetch<{ message: string; question: QuestionReviewDetail }>(
    `/questions/${encodeURIComponent(questionId)}/review/decision`,
    {
      method: "PATCH",
      body,
    },
  );
}
