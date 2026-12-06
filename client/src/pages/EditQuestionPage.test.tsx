import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { QuestionReviewDetail } from "@x02/shared";
import EditQuestionPage from "./EditQuestionPage.tsx";
import { ApiError } from "../api/client.ts";
import {
  getQuestionDetailsForReview,
  updateQuestionDuringReview,
} from "../api/questions.ts";

vi.mock("../api/questions.ts", () => ({
  getQuestionDetailsForReview: vi.fn(),
  updateQuestionDuringReview: vi.fn(),
}));

const mockGetQuestionDetailsForReview = vi.mocked(
  getQuestionDetailsForReview,
);
const mockUpdateQuestionDuringReview = vi.mocked(
  updateQuestionDuringReview,
);

const question: QuestionReviewDetail = {
  id: "11111111-1111-4111-8111-111111111111",
  createdAt: "2026-10-20T10:00:00.000Z",
  updatedAt: "2026-10-29T10:00:00.000Z",
  answerType: "MULTIPLE_CHOICE",
  content: {
    text: "Who is responsible for maximizing the value of the product?",
    options: [
      { id: "A", text: "The Product Owner" },
      { id: "B", text: "The Scrum Master" },
    ],
  },
  answerKey: {
    correctOptionIds: ["A"],
  },
  category: "PSPO",
  difficulty: undefined,
  reviewStatus: "PENDING",
  author: {
    username: "question-author",
  },
};

function renderPage() {
  return render(
    <MemoryRouter
      initialEntries={[`/questions/${question.id}/edit`]}
    >
      <Routes>
        <Route
          path="/questions/:questionId/edit"
          element={<EditQuestionPage />}
        />
        <Route
          path="/questions/:questionId"
          element={<h1>Question details</h1>}
        />
        <Route
          path="/questions"
          element={<h1>Questions list</h1>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("EditQuestionPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockGetQuestionDetailsForReview.mockResolvedValue({
      question,
    });

    mockUpdateQuestionDuringReview.mockResolvedValue({
      message: "Question updated for review.",
      question,
    });
  });

  it("loads a pending question for editing", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Edit question" }),
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Question text"),
    ).toHaveValue(
      "Who is responsible for maximizing the value of the product?",
    );

    expect(mockGetQuestionDetailsForReview).toHaveBeenCalledWith(
      question.id,
    );
  });

  it("updates a pending question and navigates to its details", async () => {
    renderPage();
  
    const questionText = await screen.findByLabelText("Question text");
  
    fireEvent.change(questionText, {
      target: {
        value: "Who is accountable for maximizing product value?",
      },
    });
  
    fireEvent.change(screen.getByLabelText("Difficulty"), {
      target: { value: "Medium" },
    });
  
    fireEvent.click(
      screen.getByRole("button", { name: "Save changes" }),
    );
  
    await waitFor(() => {
      expect(mockUpdateQuestionDuringReview).toHaveBeenCalledWith(
        question.id,
        {
          answerType: "MULTIPLE_CHOICE",
          content: {
            text: "Who is accountable for maximizing product value?",
            options: [
              { id: "A", text: "The Product Owner" },
              { id: "B", text: "The Scrum Master" },
            ],
          },
          answerKey: {
            correctOptionIds: ["A"],
          },
          category: "PSPO",
          difficulty: "Medium",
        },
      );
    });
  
    expect(
      await screen.findByRole("heading", { name: "Question details" }),
    ).toBeInTheDocument();
  });

  it("allows changing the correct answer options", async () => {
    renderPage();
  
    const optionA = await screen.findByRole("checkbox", {
      name: "Option A is correct",
    });
    const optionB = screen.getByRole("checkbox", {
      name: "Option B is correct",
    });
  
    expect(optionA).toBeChecked();
    expect(optionB).not.toBeChecked();
  
    fireEvent.click(optionA);
    fireEvent.click(optionB);
  
    expect(optionA).not.toBeChecked();
    expect(optionB).toBeChecked();
  
    fireEvent.change(screen.getByLabelText("Difficulty"), {
      target: { value: "Medium" },
    });
  
    fireEvent.click(
      screen.getByRole("button", { name: "Save changes" }),
    );
  
    await waitFor(() => {
      expect(mockUpdateQuestionDuringReview).toHaveBeenCalledWith(
        question.id,
        {
          answerType: "MULTIPLE_CHOICE",
          content: question.content,
          answerKey: {
            correctOptionIds: ["B"],
          },
          category: "PSPO",
          difficulty: "Medium",
        },
      );
    });
  });

  it("does not allow editing a question that is no longer pending", async () => {
    mockGetQuestionDetailsForReview.mockResolvedValue({
      question: {
        ...question,
        reviewStatus: "APPROVED",
      },
    });

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Only questions pending review can be edited.",
    );

    expect(
      screen.queryByRole("button", { name: "Save changes" }),
    ).not.toBeInTheDocument();

    expect(mockUpdateQuestionDuringReview).not.toHaveBeenCalled();
  });

  it("shows the server error when saving fails", async () => {
    mockUpdateQuestionDuringReview.mockRejectedValue(
      new ApiError(
        409,
        "Only questions pending review can be edited.",
      ),
    );
  
    renderPage();
  
    const questionText = await screen.findByLabelText("Question text");
  
    fireEvent.change(questionText, {
      target: {
        value: "Updated question text",
      },
    });
  
    fireEvent.change(screen.getByLabelText("Difficulty"), {
      target: { value: "Medium" },
    });
  
    fireEvent.click(
      screen.getByRole("button", { name: "Save changes" }),
    );
  
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Only questions pending review can be edited.",
    );
  
    expect(mockUpdateQuestionDuringReview).toHaveBeenCalled();
  });

  it("returns to question details when Cancel is clicked", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Edit question" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "Cancel" }));

    expect(
      await screen.findByRole("heading", { name: "Question details" }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", { name: "Questions list" }),
    ).not.toBeInTheDocument();

    expect(mockUpdateQuestionDuringReview).not.toHaveBeenCalled();
  });

  it("shows a not-found message when the question does not exist", async () => {
    mockGetQuestionDetailsForReview.mockRejectedValue(
      new ApiError(404, "Question not found."),
    );

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The question could not be found.",
    );
  });

  it("shows an error when loading question details fails", async () => {
    mockGetQuestionDetailsForReview.mockRejectedValue(
      new Error("Network error"),
    );

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load question details. Please try again.",
    );
  });
});
