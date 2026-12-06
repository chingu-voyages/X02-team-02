import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { QuestionReviewDetail } from "@x02/shared";
import QuestionDetailsPage from "./QuestionDetailsPage.tsx";
import { ApiError } from "../api/client.ts";
import {
  getQuestionDetails,
  getQuestionDetailsForReview,
  submitQuestionReview,
} from "../api/questions.ts";

vi.mock("../api/questions.ts", () => ({
  getQuestionDetails: vi.fn(),
  getQuestionDetailsForReview: vi.fn(),
  submitQuestionReview: vi.fn(),
}));

const mockGetQuestionDetails = vi.mocked(getQuestionDetails);
const mockGetQuestionDetailsForReview = vi.mocked(
  getQuestionDetailsForReview,
);
const mockSubmitQuestionReview = vi.mocked(submitQuestionReview);

const mockUseAuth = vi.hoisted(() => vi.fn());

vi.mock("../auth/useAuth.ts", () => ({
  useAuth: mockUseAuth,
}));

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

const reviewQuestion: QuestionReviewDetail = {
  ...question,
  editedAt: "2026-10-25T10:00:00.000Z",
  editedBy: {
    username: "editor-user",
  },
  reviewedAt: "2026-10-28T10:00:00.000Z",
  reviewedBy: {
    username: "reviewer-user",
  },
  flaggedAt: "2026-10-27T10:00:00.000Z",
  flaggedReason: "Needs clarification.",
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={[`/questions/${question.id}`]}>
      <Routes>
        <Route
          path="/questions/:questionId"
          element={<QuestionDetailsPage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("QuestionDetailsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockUseAuth.mockReturnValue({
      user: {
        id: "admin-1",
        role: "ADMIN",
      },
      status: "authenticated",
    });
  });

  it("loads question details for an admin using the review endpoint", async () => {
    mockGetQuestionDetailsForReview.mockResolvedValue({
      question: reviewQuestion,
    });

    renderPage();

    expect(
      await screen.findByText(
        "Who is responsible for maximizing the value of the product?",
      ),
    ).toBeInTheDocument();

    expect(mockGetQuestionDetailsForReview).toHaveBeenCalledWith(
      question.id,
    );

    expect(mockGetQuestionDetails).not.toHaveBeenCalled();

    expect(screen.getByText("Review metadata")).toBeInTheDocument();
    expect(screen.getByText("question-author")).toBeInTheDocument();
    expect(screen.getByText("editor-user")).toBeInTheDocument();
    expect(screen.getByText("reviewer-user")).toBeInTheDocument();
    expect(screen.getByText("Needs clarification.")).toBeInTheDocument();
  });

  it("loads question details for a Question Manager using the review endpoint", async () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: "manager-1",
        role: "QUESTION_MANAGER",
      },
      status: "authenticated",
    });

    mockGetQuestionDetailsForReview.mockResolvedValue({
      question: reviewQuestion,
    });

    renderPage();

    expect(
      await screen.findByText(
        "Who is responsible for maximizing the value of the product?",
      ),
    ).toBeInTheDocument();

    expect(mockGetQuestionDetailsForReview).toHaveBeenCalledWith(
      question.id,
    );

    expect(mockGetQuestionDetails).not.toHaveBeenCalled();

    expect(screen.getByText("Review metadata")).toBeInTheDocument();
    expect(screen.getByText("reviewer-user")).toBeInTheDocument();
  });

  it("loads regular question details for a learner without showing review metadata", async () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: "learner-1",
        role: "LEARNER",
      },
      status: "authenticated",
    });

    mockGetQuestionDetails.mockResolvedValue({
      question,
    });

    renderPage();

    expect(
      await screen.findByText(
        "Who is responsible for maximizing the value of the product?",
      ),
    ).toBeInTheDocument();

    expect(mockGetQuestionDetails).toHaveBeenCalledWith(question.id);
    expect(mockGetQuestionDetailsForReview).not.toHaveBeenCalled();

    expect(
      screen.queryByText("Review metadata"),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByText("question-author"),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("group", { name: "Review actions" }),
    ).not.toBeInTheDocument();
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

  it("shows an error message when loading question details fails", async () => {
    mockGetQuestionDetailsForReview.mockRejectedValue(
      new Error("Network error"),
    );

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load question details. Please try again.",
    );
  });

  it("approves a pending question", async () => {
    mockGetQuestionDetailsForReview.mockResolvedValue({
      question,
    });
  
    mockSubmitQuestionReview.mockResolvedValue({
      message: "Question approved successfully.",
      question: {
        ...question,
        reviewStatus: "APPROVED",
        reviewedAt: "2026-12-06T10:00:00.000Z",
        reviewedById: "admin-1",
      },
    });
  
    renderPage();
  
    await screen.findByText(
      "Who is responsible for maximizing the value of the product?",
    );
  
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
  
    await waitFor(() => {
      expect(mockSubmitQuestionReview).toHaveBeenCalledWith(
        question.id,
        { decision: "APPROVED" },
      );
    });
  
    expect(
      await screen.findByText("Approved"),
    ).toBeInTheDocument();
  
    expect(
      screen.queryByRole("button", { name: "Approve" }),
    ).not.toBeInTheDocument();
  });
  
  it("rejects a pending question with feedback", async () => {
    mockGetQuestionDetailsForReview.mockResolvedValue({
      question,
    });
  
    mockSubmitQuestionReview.mockResolvedValue({
      message: "Question rejected successfully.",
      question: {
        ...question,
        reviewStatus: "REJECTED",
        reviewedAt: "2026-12-06T10:00:00.000Z",
        reviewedById: "admin-1",
        reviewFeedback: "The question needs clarification.",
      },
    });
  
    renderPage();
  
    await screen.findByText(
      "Who is responsible for maximizing the value of the product?",
    );
  
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
  
    fireEvent.change(screen.getByLabelText("Rejection feedback"), {
      target: { value: "The question needs clarification." },
    });
  
    fireEvent.click(
      screen.getByRole("button", { name: "Confirm rejection" }),
    );
  
    await waitFor(() => {
      expect(mockSubmitQuestionReview).toHaveBeenCalledWith(
        question.id,
        {
          decision: "REJECTED",
          feedback: "The question needs clarification.",
        },
      );
    });
  
    expect(
      await screen.findByText("Rejected"),
    ).toBeInTheDocument();
  });
  
  it("requires feedback before rejecting a question", async () => {
    mockGetQuestionDetailsForReview.mockResolvedValue({
      question,
    });
  
    renderPage();
  
    await screen.findByText(
      "Who is responsible for maximizing the value of the product?",
    );
  
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
  
    fireEvent.click(
      screen.getByRole("button", { name: "Confirm rejection" }),
    );
  
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Feedback is required when rejecting a question.",
    );
  
    expect(mockSubmitQuestionReview).not.toHaveBeenCalled();
  });
  
  it("shows an API error when the review decision fails", async () => {
    mockGetQuestionDetailsForReview.mockResolvedValue({
      question,
    });
  
    mockSubmitQuestionReview.mockRejectedValue(
      new ApiError(
        409,
        "Only questions pending review can be approved or rejected.",
      ),
    );
  
    renderPage();
  
    await screen.findByText(
      "Who is responsible for maximizing the value of the product?",
    );
  
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
  
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Only questions pending review can be approved or rejected.",
    );
  });  
});
